# `@shopify/shopify-app-session-storage-convex`

This package implements the `SessionStorage` interface from `@shopify/shopify-app-session-storage` using [Convex](https://convex.dev) as the backend. This allows you to store Shopify OAuth session data in Convex's serverless database with real-time synchronization capabilities.

## Features

- 🚀 **Serverless & Scalable**: Built on Convex's serverless infrastructure
- 🔄 **Real-time**: Leverage Convex's real-time data synchronization
- 🔐 **Authentication Integration**: Seamlessly integrate Shopify sessions with Convex auth
- 🧹 **Automatic Cleanup**: Built-in cron job for cleaning expired sessions
- 📊 **Type-safe**: Full TypeScript support with generated types

## Installation

```bash
npm install @shopify/shopify-app-session-storage-convex convex
# or
pnpm add @shopify/shopify-app-session-storage-convex convex
```

## Quick Start

### 1. Set up the Convex Component

First, copy the Convex component files from this package to your Convex directory:

```bash
cp -r node_modules/@shopify/shopify-app-session-storage-convex/convex-component/* convex/
```

Or manually create the following files in your `convex/` directory:

**`convex/schema.ts`**:
```typescript
import {defineSchema, defineTable} from 'convex/server';
import {v} from 'convex/values';

export default defineSchema({
  shopifySessions: defineTable({
    id: v.string(),
    shop: v.string(),
    state: v.string(),
    isOnline: v.boolean(),
    scope: v.optional(v.string()),
    expires: v.optional(v.string()),
    accessToken: v.optional(v.string()),
    userId: v.optional(v.string()),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    email: v.optional(v.string()),
    locale: v.optional(v.string()),
    emailVerified: v.optional(v.boolean()),
    accountOwner: v.optional(v.boolean()),
    collaborator: v.optional(v.boolean()),
  })
    .index('by_id', ['id'])
    .index('by_shop', ['shop'])
    .index('by_shop_and_online', ['shop', 'isOnline']),
});
```

Copy the remaining files:
- `convex/shopifySessions.ts` - Session CRUD operations
- `convex/auth.ts` - Authentication helpers
- `convex/crons.ts` - Automated cleanup

### 2. Deploy Convex Schema

```bash
npx convex dev
# or for production
npx convex deploy
```

### 3. Use in Your Shopify App (SvelteKit)

**`src/lib/shopify.server.ts`**:
```typescript
import '@shopify/shopify-app-sveltekit/adapters/node';
import {shopifyApp, ApiVersion, AppDistribution} from '@shopify/shopify-app-sveltekit/server';
import {ConvexHttpClient} from 'convex/browser';
import {ConvexSessionStorage} from '@shopify/shopify-app-session-storage-convex';
import {api} from '../convex/_generated/api';
import {
  SHOPIFY_API_KEY,
  SHOPIFY_API_SECRET,
  SHOPIFY_APP_URL,
  SCOPES,
  CONVEX_URL
} from '$env/static/private';

// Initialize Convex client
const convex = new ConvexHttpClient(CONVEX_URL);

// Create session storage with Convex
const sessionStorage = new ConvexSessionStorage({
  client: convex,
  api
});

const shopify = shopifyApp({
  apiKey: SHOPIFY_API_KEY,
  apiSecretKey: SHOPIFY_API_SECRET || '',
  apiVersion: ApiVersion.January25,
  scopes: SCOPES?.split(','),
  appUrl: SHOPIFY_APP_URL || '',
  authPathPrefix: '/auth',
  sessionStorage, // Use Convex session storage
  distribution: AppDistribution.AppStore,
  future: {
    unstable_newEmbeddedAuthStrategy: true
  }
});

export default shopify;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
```

## Convex Component API

### Queries

#### `loadSession`
Load a session by ID:
```typescript
import {api} from './convex/_generated/api';

const session = await convex.query(api.shopifySessions.loadSession, {
  id: 'offline_myshop.myshopify.com'
});
```

#### `findSessionsByShop`
Find all sessions for a specific shop:
```typescript
const sessions = await convex.query(api.shopifySessions.findSessionsByShop, {
  shop: 'myshop.myshopify.com'
});
```

#### `getOnlineSession`
Get the online session for a shop:
```typescript
const onlineSession = await convex.query(api.shopifySessions.getOnlineSession, {
  shop: 'myshop.myshopify.com'
});
```

#### `getOfflineSession`
Get the offline session for a shop:
```typescript
const offlineSession = await convex.query(api.shopifySessions.getOfflineSession, {
  shop: 'myshop.myshopify.com'
});
```

### Mutations

#### `storeSession`
Store or update a session:
```typescript
await convex.mutation(api.shopifySessions.storeSession, {
  id: 'offline_myshop.myshopify.com',
  shop: 'myshop.myshopify.com',
  state: 'state_value',
  isOnline: false,
  accessToken: 'shpat_xxx',
  scope: 'read_products,write_orders'
});
```

#### `deleteSession`
Delete a single session:
```typescript
await convex.mutation(api.shopifySessions.deleteSession, {
  id: 'offline_myshop.myshopify.com'
});
```

#### `deleteSessions`
Delete multiple sessions:
```typescript
await convex.mutation(api.shopifySessions.deleteSessions, {
  ids: ['session_id_1', 'session_id_2']
});
```

#### `cleanupExpiredSessions`
Manually trigger cleanup of expired sessions (also runs automatically via cron):
```typescript
const result = await convex.mutation(api.shopifySessions.cleanupExpiredSessions, {});
console.log(`Deleted ${result.deletedCount} expired sessions`);
```

## Authentication Helpers

The package includes authentication helpers to integrate Shopify sessions with your Convex queries and mutations:

```typescript
import {api} from './convex/_generated/api';

// Verify a Shopify session
export const myProtectedQuery = query({
  args: { sessionId: v.string() },
  handler: async (ctx, { sessionId }) => {
    const session = await ctx.runQuery(api.auth.verifyShopifySession, {
      sessionToken: sessionId
    });

    if (!session) {
      throw new Error('Invalid session');
    }

    // Use session data...
    return { shop: session.shop };
  },
});

// Check if session has a specific scope
const hasWriteProducts = await convex.query(api.auth.hasScope, {
  sessionId: 'session_id',
  requiredScope: 'write_products'
});
```

## Automatic Session Cleanup

The package includes a cron job that automatically cleans up expired sessions every hour. This is configured in `convex/crons.ts`:

```typescript
import {cronJobs} from 'convex/server';
import {internal} from './_generated/api';

const crons = cronJobs();

crons.hourly(
  'cleanup-expired-sessions',
  {hourUTC: 0},
  internal.shopifySessions.cleanupExpiredSessions,
);

export default crons;
```

## Environment Variables

Make sure to set the following environment variables:

```env
# Shopify App Credentials
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SHOPIFY_APP_URL=https://your-app.com
SCOPES=read_products,write_orders

# Convex
CONVEX_URL=https://your-convex-deployment.convex.cloud
```

## TypeScript Support

This package is fully typed and works seamlessly with TypeScript. The Convex generated types will provide autocomplete and type checking for all queries and mutations.

## Development

To work on this package:

```bash
# Install dependencies
pnpm install

# Build the package
pnpm build

# Run tests
pnpm test

# Lint
pnpm lint
```

## Resources

- [Shopify App Development](https://shopify.dev/docs/apps)
- [Convex Documentation](https://docs.convex.dev)
- [Session Storage Options](https://github.com/Shopify/shopify-app-js/tree/main/packages/apps/session-storage)

## License

MIT © Shopify Inc.
