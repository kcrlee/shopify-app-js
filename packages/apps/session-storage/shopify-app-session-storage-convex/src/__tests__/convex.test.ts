import {Session} from '@shopify/shopify-api';
import {batteryOfTests} from '@shopify/shopify-app-session-storage-test-utils';
import {ConvexHttpClient} from 'convex/browser';

import {ConvexSessionStorage} from '../convex';

// Mock Convex client
class MockConvexClient {
  private sessions: Map<string, any> = new Map();

  async mutation(endpoint: any, args: any): Promise<any> {
    const endpointName = endpoint.toString();

    if (endpointName.includes('storeSession')) {
      this.sessions.set(args.id, args);
      return true;
    }

    if (endpointName.includes('deleteSession') && !endpointName.includes('deleteSessions')) {
      this.sessions.delete(args.id);
      return true;
    }

    if (endpointName.includes('deleteSessions')) {
      args.ids.forEach((id: string) => this.sessions.delete(id));
      return true;
    }

    if (endpointName.includes('cleanupExpiredSessions')) {
      const now = new Date().toISOString();
      let deletedCount = 0;

      for (const [id, session] of this.sessions.entries()) {
        if (session.expires && session.expires < now) {
          this.sessions.delete(id);
          deletedCount++;
        }
      }

      return {deletedCount};
    }

    throw new Error(`Unknown mutation: ${endpointName}`);
  }

  async query(endpoint: any, args: any): Promise<any> {
    const endpointName = endpoint.toString();

    if (endpointName.includes('loadSession')) {
      return this.sessions.get(args.id) || null;
    }

    if (endpointName.includes('findSessionsByShop')) {
      const results: any[] = [];
      for (const session of this.sessions.values()) {
        if (session.shop === args.shop) {
          results.push(session);
        }
      }
      return results;
    }

    if (endpointName.includes('getOnlineSession')) {
      for (const session of this.sessions.values()) {
        if (session.shop === args.shop && session.isOnline) {
          return session;
        }
      }
      return null;
    }

    if (endpointName.includes('getOfflineSession')) {
      for (const session of this.sessions.values()) {
        if (session.shop === args.shop && !session.isOnline) {
          return session;
        }
      }
      return null;
    }

    throw new Error(`Unknown query: ${endpointName}`);
  }
}

describe('ConvexSessionStorage', () => {
  let storage: ConvexSessionStorage;
  let mockClient: MockConvexClient;

  beforeEach(async () => {
    mockClient = new MockConvexClient();

    // Create mock API object
    const mockApi = {
      shopifySessions: {
        storeSession: 'shopifySessions:storeSession',
        loadSession: 'shopifySessions:loadSession',
        deleteSession: 'shopifySessions:deleteSession',
        deleteSessions: 'shopifySessions:deleteSessions',
        findSessionsByShop: 'shopifySessions:findSessionsByShop',
        getOnlineSession: 'shopifySessions:getOnlineSession',
        getOfflineSession: 'shopifySessions:getOfflineSession',
        cleanupExpiredSessions: 'shopifySessions:cleanupExpiredSessions',
      },
    };

    storage = new ConvexSessionStorage({
      client: mockClient as unknown as ConvexHttpClient,
      api: mockApi,
    });
  });

  batteryOfTests(async () => storage);

  describe('ConvexSessionStorage-specific tests', () => {
    it('should handle session with online access info correctly', async () => {
      const session = new Session({
        id: 'test_session_with_user',
        shop: 'test-shop.myshopify.com',
        state: 'test-state',
        isOnline: true,
      });

      session.scope = 'read_products,write_orders';
      session.accessToken = 'test_token';
      session.expires = new Date(Date.now() + 86400000); // 24 hours from now

      // Set online access info
      session.onlineAccessInfo = {
        expires_in: 86400,
        associated_user_scope: 'read_products,write_orders',
        associated_user: {
          id: 12345,
          first_name: 'John',
          last_name: 'Doe',
          email: 'john@example.com',
          locale: 'en',
          email_verified: true,
          account_owner: true,
          collaborator: false,
        },
      };

      // Store the session
      const stored = await storage.storeSession(session);
      expect(stored).toBe(true);

      // Load the session back
      const loaded = await storage.loadSession(session.id);
      expect(loaded).toBeDefined();
      expect(loaded?.id).toBe(session.id);
      expect(loaded?.shop).toBe(session.shop);
      expect(loaded?.onlineAccessInfo?.associated_user.first_name).toBe('John');
      expect(loaded?.onlineAccessInfo?.associated_user.email).toBe('john@example.com');
    });

    it('should find sessions by shop correctly', async () => {
      const shop = 'test-shop.myshopify.com';

      // Create offline session
      const offlineSession = new Session({
        id: `offline_${shop}`,
        shop,
        state: 'test-state',
        isOnline: false,
      });
      offlineSession.accessToken = 'offline_token';

      // Create online session
      const onlineSession = new Session({
        id: `test_${Date.now()}`,
        shop,
        state: 'test-state',
        isOnline: true,
      });
      onlineSession.accessToken = 'online_token';

      // Store both sessions
      await storage.storeSession(offlineSession);
      await storage.storeSession(onlineSession);

      // Find sessions by shop
      const sessions = await storage.findSessionsByShop(shop);
      expect(sessions).toHaveLength(2);
      expect(sessions.some((s) => s.isOnline)).toBe(true);
      expect(sessions.some((s) => !s.isOnline)).toBe(true);
    });

    it('should handle session expiration correctly', async () => {
      const session = new Session({
        id: 'expiring_session',
        shop: 'test-shop.myshopify.com',
        state: 'test-state',
        isOnline: true,
      });

      // Set expiration to 1 hour from now
      const expiryDate = new Date(Date.now() + 3600000);
      session.expires = expiryDate;

      await storage.storeSession(session);

      const loaded = await storage.loadSession(session.id);
      expect(loaded?.expires).toBeDefined();
      expect(loaded?.expires?.getTime()).toBeCloseTo(expiryDate.getTime(), -3); // Within 1 second
    });
  });
});
