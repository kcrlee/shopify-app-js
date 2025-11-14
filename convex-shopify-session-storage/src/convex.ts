import {Session} from '@shopify/shopify-api';
import {SessionStorage} from '@shopify/shopify-app-session-storage';
import {ConvexHttpClient} from 'convex/browser';

export interface ConvexSessionStorageOptions {
  /**
   * The Convex HTTP client instance to use for database operations
   */
  client: ConvexHttpClient;

  /**
   * The Convex API object from your generated API
   * Import this from your convex/_generated/api file
   *
   * @example
   * ```typescript
   * import { api } from './convex/_generated/api';
   * ```
   */
  api: any;
}

/**
 * Shopify session storage implementation using Convex as the backend.
 *
 * This adapter stores Shopify sessions in a Convex database, allowing
 * for real-time synchronization and serverless scalability.
 *
 * @example
 * ```typescript
 * import { ConvexHttpClient } from 'convex/browser';
 * import { ConvexSessionStorage } from '@shopify/shopify-app-session-storage-convex';
 * import { api } from './convex/_generated/api';
 *
 * const convex = new ConvexHttpClient(process.env.CONVEX_URL);
 * const sessionStorage = new ConvexSessionStorage({ client: convex, api });
 * ```
 */
export class ConvexSessionStorage implements SessionStorage {
  private client: ConvexHttpClient;
  private api: any;

  constructor(opts: ConvexSessionStorageOptions) {
    this.client = opts.client;
    this.api = opts.api;
  }

  /**
   * Stores a Shopify session in Convex
   * @param session The session to store
   * @returns Promise<boolean> indicating success
   */
  public async storeSession(session: Session): Promise<boolean> {
    try {
      // Serialize the session to a plain object
      const sessionData = {
        id: session.id,
        shop: session.shop,
        state: session.state,
        isOnline: session.isOnline,
        scope: session.scope,
        expires: session.expires?.toISOString(),
        accessToken: session.accessToken,
        userId: session.onlineAccessInfo?.associated_user?.id?.toString(),
        firstName: session.onlineAccessInfo?.associated_user?.first_name,
        lastName: session.onlineAccessInfo?.associated_user?.last_name,
        email: session.onlineAccessInfo?.associated_user?.email,
        locale: session.onlineAccessInfo?.associated_user?.locale,
        emailVerified: session.onlineAccessInfo?.associated_user?.email_verified,
        accountOwner: session.onlineAccessInfo?.associated_user?.account_owner,
        collaborator: session.onlineAccessInfo?.associated_user?.collaborator,
      };

      await this.client.mutation(
        this.api.shopifySessions.storeSession,
        sessionData,
      );
      return true;
    } catch (error) {
      console.error('Error storing session in Convex:', error);
      return false;
    }
  }

  /**
   * Loads a Shopify session from Convex
   * @param id The session ID to load
   * @returns Promise<Session | undefined>
   */
  public async loadSession(id: string): Promise<Session | undefined> {
    try {
      const sessionData = await this.client.query(
        this.api.shopifySessions.loadSession,
        {id},
      );

      if (!sessionData) {
        return undefined;
      }

      // Reconstruct the Session object
      const session = new Session({
        id: sessionData.id,
        shop: sessionData.shop,
        state: sessionData.state,
        isOnline: sessionData.isOnline,
      });

      if (sessionData.scope) {
        session.scope = sessionData.scope;
      }

      if (sessionData.expires) {
        session.expires = new Date(sessionData.expires);
      }

      if (sessionData.accessToken) {
        session.accessToken = sessionData.accessToken;
      }

      // Reconstruct onlineAccessInfo if user data exists
      if (sessionData.userId) {
        session.onlineAccessInfo = {
          expires_in: sessionData.expires
            ? Math.floor(
                (new Date(sessionData.expires).getTime() - Date.now()) / 1000,
              )
            : 0,
          associated_user_scope: sessionData.scope || '',
          associated_user: {
            id: parseInt(sessionData.userId, 10),
            first_name: sessionData.firstName || '',
            last_name: sessionData.lastName || '',
            email: sessionData.email || '',
            locale: sessionData.locale || '',
            email_verified: sessionData.emailVerified || false,
            account_owner: sessionData.accountOwner || false,
            collaborator: sessionData.collaborator || false,
          },
        };
      }

      return session;
    } catch (error) {
      console.error('Error loading session from Convex:', error);
      return undefined;
    }
  }

  /**
   * Deletes a Shopify session from Convex
   * @param id The session ID to delete
   * @returns Promise<boolean> indicating success
   */
  public async deleteSession(id: string): Promise<boolean> {
    try {
      await this.client.mutation(this.api.shopifySessions.deleteSession, {id});
      return true;
    } catch (error) {
      console.error('Error deleting session from Convex:', error);
      return false;
    }
  }

  /**
   * Deletes multiple Shopify sessions from Convex
   * @param ids Array of session IDs to delete
   * @returns Promise<boolean> indicating success
   */
  public async deleteSessions(ids: string[]): Promise<boolean> {
    try {
      await this.client.mutation(this.api.shopifySessions.deleteSessions, {
        ids,
      });
      return true;
    } catch (error) {
      console.error('Error deleting sessions from Convex:', error);
      return false;
    }
  }

  /**
   * Finds all sessions for a specific shop
   * @param shop The shop domain to search for
   * @returns Promise<Session[]> array of sessions
   */
  public async findSessionsByShop(shop: string): Promise<Session[]> {
    try {
      const sessionDataList = await this.client.query(
        this.api.shopifySessions.findSessionsByShop,
        {shop},
      );

      return sessionDataList.map((sessionData: any) => {
        const session = new Session({
          id: sessionData.id,
          shop: sessionData.shop,
          state: sessionData.state,
          isOnline: sessionData.isOnline,
        });

        if (sessionData.scope) {
          session.scope = sessionData.scope;
        }

        if (sessionData.expires) {
          session.expires = new Date(sessionData.expires);
        }

        if (sessionData.accessToken) {
          session.accessToken = sessionData.accessToken;
        }

        // Reconstruct onlineAccessInfo if user data exists
        if (sessionData.userId) {
          session.onlineAccessInfo = {
            expires_in: sessionData.expires
              ? Math.floor(
                  (new Date(sessionData.expires).getTime() - Date.now()) / 1000,
                )
              : 0,
            associated_user_scope: sessionData.scope || '',
            associated_user: {
              id: parseInt(sessionData.userId, 10),
              first_name: sessionData.firstName || '',
              last_name: sessionData.lastName || '',
              email: sessionData.email || '',
              locale: sessionData.locale || '',
              email_verified: sessionData.emailVerified || false,
              account_owner: sessionData.accountOwner || false,
              collaborator: sessionData.collaborator || false,
            },
          };
        }

        return session;
      });
    } catch (error) {
      console.error('Error finding sessions by shop in Convex:', error);
      return [];
    }
  }
}
