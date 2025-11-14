# Convex Shopify Session Storage

A session storage adapter for Shopify apps using [Convex](https://convex.dev) as the backend. This package provides real-time, serverless session management for Shopify OAuth flows.

## Features

- 🚀 **Serverless & Scalable** - Built on Convex's serverless infrastructure
- 🔄 **Real-time** - Leverage Convex's real-time data synchronization
- 🔐 **Authentication Integration** - Seamlessly integrate Shopify sessions with Convex auth
- 🧹 **Automatic Cleanup** - Built-in cron job for cleaning expired sessions
- 📊 **Type-safe** - Full TypeScript support with generated types
- ⚡ **Fast** - Optimized indexes for quick session lookups

## Installation

```bash
npm install convex-shopify-session-storage convex
# or
pnpm add convex-shopify-session-storage convex
# or
yarn add convex-shopify-session-storage convex
```

## Quick Start

### 1. Set up the Convex Component

Copy the Convex component files to your Convex directory:

```bash
# From your project root
cp -r node_modules/convex-shopify-session-storage/convex-component/* convex/
```

Or manually create these files in your `convex/` directory:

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

Copy the included files:
- `convex/shopifySessions.ts` - Session CRUD operations
- `convex/auth.ts` - Authentication helpers
- `convex/crons.ts` - Automated cleanup

### 2. Deploy Convex Schema

```bash
npx convex dev
# or for production
npx convex deploy
```

### 3. Use in Your Shopify App

**With `shopify-app-sveltekit`:**

```typescript
// src/lib/shopify.server.ts
import {shopifyApp, ApiVersion, AppDistribution} from 'shopify-app-sveltekit/server';
import {ConvexHttpClient} from 'convex/browser';
import {ConvexSessionStorage} from 'convex-shopify-session-storage';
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
  apiSecretKey: SHOPIFY_API_SECRET,
  apiVersion: ApiVersion.January25,
  scopes: SCOPES.split(','),
  appUrl: SHOPIFY_APP_URL,
  authPathPrefix: '/auth',
  sessionStorage, // Use Convex session storage
  distribution: AppDistribution.AppStore,
  future: {
    unstable_newEmbeddedAuthStrategy: true
  }
});

export default shopify;
```

**With `@shopify/shopify-app-remix`:**

```typescript
// app/shopify.server.ts
import '@shopify/shopify-app-remix/adapters/node';
import {shopifyApp, ApiVersion} from '@shopify/shopify-app-remix/server';
import {ConvexHttpClient} from 'convex/browser';
import {ConvexSessionStorage} from 'convex-shopify-session-storage';
import {api} from '../convex/_generated/api';

const convex = new ConvexHttpClient(process.env.CONVEX_URL);

const sessionStorage = new ConvexSessionStorage({
  client: convex,
  api
});

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY!,
  apiSecretKey: process.env.SHOPIFY_API_SECRET!,
  apiVersion: ApiVersion.January25,
  scopes: process.env.SCOPES!.split(','),
  appUrl: process.env.SHOPIFY_APP_URL!,
  sessionStorage,
});

export default shopify;
```

## API Reference

### ConvexSessionStorage

Main class that implements the `SessionStorage` interface.

```typescript
import {ConvexSessionStorage} from 'convex-shopify-session-storage';
import {ConvexHttpClient} from 'convex/browser';
import {api} from './convex/_generated/api';

const storage = new ConvexSessionStorage({
  client: new ConvexHttpClient(process.env.CONVEX_URL),
  api
});
```

### Methods

#### `storeSession(session: Session): Promise<boolean>`
Stores or updates a session in Convex.

#### `loadSession(id: string): Promise<Session | undefined>`
Loads a session by ID.

#### `deleteSession(id: string): Promise<boolean>`
Deletes a single session.

#### `deleteSessions(ids: string[]): Promise<boolean>`
Deletes multiple sessions.

#### `findSessionsByShop(shop: string): Promise<Session[]>`
Finds all sessions for a specific shop.

## Convex Queries & Mutations

### Queries

#### `loadSession`
```typescript
const session = await convex.query(api.shopifySessions.loadSession, {
  id: 'offline_myshop.myshopify.com'
});
```

#### `findSessionsByShop`
```typescript
const sessions = await convex.query(api.shopifySessions.findSessionsByShop, {
  shop: 'myshop.myshopify.com'
});
```

#### `getOnlineSession`
```typescript
const onlineSession = await convex.query(api.shopifySessions.getOnlineSession, {
  shop: 'myshop.myshopify.com'
});
```

#### `getOfflineSession`
```typescript
const offlineSession = await convex.query(api.shopifySessions.getOfflineSession, {
  shop: 'myshop.myshopify.com'
});
```

### Mutations

#### `storeSession`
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
```typescript
await convex.mutation(api.shopifySessions.deleteSession, {
  id: 'offline_myshop.myshopify.com'
});
```

#### `deleteSessions`
```typescript
await convex.mutation(api.shopifySessions.deleteSessions, {
  ids: ['session_id_1', 'session_id_2']
});
```

#### `cleanupExpiredSessions`
```typescript
const result = await convex.mutation(api.shopifySessions.cleanupExpiredSessions, {});
console.log(`Deleted ${result.deletedCount} expired sessions`);
```

## Authentication Helpers

The package includes helpers to integrate Shopify sessions with Convex authentication:

### `verifyShopifySession`
```typescript
import {api} from './convex/_generated/api';

export const myProtectedQuery = query({
  args: { sessionId: v.string() },
  handler: async (ctx, { sessionId }) => {
    const session = await ctx.runQuery(api.auth.verifyShopifySession, {
      sessionToken: sessionId
    });

    if (!session) {
      throw new Error('Invalid session');
    }

    return { shop: session.shop };
  },
});
```

### `hasScope`
```typescript
const hasWriteProducts = await convex.query(api.auth.hasScope, {
  sessionId: 'session_id',
  requiredScope: 'write_products'
});
```

### `refreshSession`
```typescript
await convex.mutation(api.auth.refreshSession, {
  sessionId: 'session_id',
  newExpiry: new Date(Date.now() + 86400000).toISOString()
});
```

## Automatic Session Cleanup

The package includes a cron job that runs hourly to clean up expired sessions:

```typescript
// convex/crons.ts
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

```env
# Shopify
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SHOPIFY_APP_URL=https://your-app.com
SCOPES=read_products,write_orders

# Convex
CONVEX_URL=https://your-deployment.convex.cloud
```

## Database Schema

Sessions are stored with the following fields:

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique session identifier |
| `shop` | string | Shop domain (e.g., 'shop.myshopify.com') |
| `state` | string | OAuth state parameter |
| `isOnline` | boolean | Whether this is an online access token |
| `scope` | string? | Granted OAuth scopes |
| `expires` | string? | Expiration timestamp (ISO string) |
| `accessToken` | string? | Shopify access token |
| `userId` | string? | Associated user ID (for online tokens) |
| `firstName` | string? | User's first name |
| `lastName` | string? | User's last name |
| `email` | string? | User's email |
| `locale` | string? | User's locale |
| `emailVerified` | boolean? | Email verification status |
| `accountOwner` | boolean? | Whether user is account owner |
| `collaborator` | boolean? | Whether user is a collaborator |

### Indexes

- `by_id` - Primary lookup by session ID
- `by_shop` - Find all sessions for a shop
- `by_shop_and_online` - Filter online/offline sessions per shop

## TypeScript Support

Full TypeScript support with generated types from Convex:

```typescript
import type {Doc} from './convex/_generated/dataModel';
import type {api} from './convex/_generated/api';

type ShopifySession = Doc<'shopifySessions'>;
```

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Test
npm test

# Lint
npm run lint
```

## Comparison with Other Storage Adapters

| Feature | Convex | PostgreSQL | Redis | Memory |
|---------|--------|------------|-------|--------|
| Serverless | ✅ | ❌ | ❌ | ✅ |
| Real-time | ✅ | ❌ | ❌ | ❌ |
| Auto-scaling | ✅ | ❌ | ❌ | ✅ |
| Persistence | ✅ | ✅ | ✅ | ❌ |
| Auth Integration | ✅ | ❌ | ❌ | ❌ |
| Auto Cleanup | ✅ | Manual | Manual | N/A |

## License

MIT

## Resources

- [Convex Documentation](https://docs.convex.dev)
- [Shopify App Development](https://shopify.dev/docs/apps)
- [Session Storage Guide](https://shopify.dev/docs/apps/build/authentication-authorization/session-storage)
- [shopify-app-sveltekit](https://www.npmjs.com/package/shopify-app-sveltekit)
