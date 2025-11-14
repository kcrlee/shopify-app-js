# Shopify App SvelteKit

A library to simplify building Shopify Apps with SvelteKit 2.

This package provides a complete integration layer between Shopify's OAuth system and SvelteKit, including session management, authentication, webhooks, and API clients.

## Features

- 🔐 **OAuth Authentication** - Complete OAuth flow implementation for Shopify apps
- 🔄 **Session Management** - Flexible session storage with support for various backends
- 📡 **Webhook Handling** - Built-in webhook verification and processing
- 🛡️ **CSRF Protection** - Automatic CSRF token validation
- 📊 **API Clients** - Pre-configured Admin and Storefront API clients
- 💳 **Billing Support** - Integrated billing management
- 🎯 **TypeScript** - Full TypeScript support with type definitions
- ⚡ **SvelteKit 2** - Optimized for SvelteKit 2 and the latest web standards

## Installation

```bash
npm install shopify-app-sveltekit
# or
pnpm add shopify-app-sveltekit
# or
yarn add shopify-app-sveltekit
```

## Quick Start

### 1. Set up your Shopify app configuration

Create a `src/lib/shopify.server.ts` file:

```typescript
import 'shopify-app-sveltekit/adapters/node';
import {
  shopifyApp,
  ApiVersion,
  AppDistribution,
  LogSeverity
} from 'shopify-app-sveltekit/server';
import { MemorySessionStorage } from '@shopify/shopify-app-session-storage-memory';
import {
  SHOPIFY_API_KEY,
  SHOPIFY_API_SECRET,
  SHOPIFY_APP_URL,
  SCOPES
} from '$env/static/private';

const shopify = shopifyApp({
  apiKey: SHOPIFY_API_KEY,
  apiSecretKey: SHOPIFY_API_SECRET,
  apiVersion: ApiVersion.January25,
  scopes: SCOPES.split(','),
  appUrl: SHOPIFY_APP_URL,
  authPathPrefix: '/auth',
  sessionStorage: new MemorySessionStorage(),
  distribution: AppDistribution.AppStore,
  future: {
    unstable_newEmbeddedAuthStrategy: true
  },
  logger: {
    level: LogSeverity.Debug
  }
});

export default shopify;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;
```

### 2. Set up environment variables

Create a `.env` file:

```env
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SHOPIFY_APP_URL=https://your-app-url.com
SCOPES=read_products,write_products
```

### 3. Create authentication routes

**`src/routes/auth/+server.ts`** - OAuth entry point:

```typescript
import shopify from '$lib/shopify.server';
import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
  const shop = url.searchParams.get('shop');

  if (!shop) {
    throw new Error('Missing shop parameter');
  }

  await shopify.login({ rawRequest: new Request(url.toString()) });
};
```

**`src/routes/auth/callback/+server.ts`** - OAuth callback:

```typescript
import shopify from '$lib/shopify.server';
import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, request }) => {
  const { session } = await shopify.authenticate.admin(request);

  // Redirect to your app after successful authentication
  throw redirect(302, '/');
};
```

### 4. Use in your routes

**Protected route example** - `src/routes/api/products/+server.ts`:

```typescript
import shopify from '$lib/shopify.server';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request }) => {
  const { admin } = await shopify.authenticate.admin(request);

  const response = await admin.graphql(`
    query {
      products(first: 10) {
        edges {
          node {
            id
            title
            handle
          }
        }
      }
    }
  `);

  const data = await response.json();
  return json(data);
};
```

## API Reference

### Main Export: `shopifyApp(config)`

Creates a Shopify app instance with the provided configuration.

**Configuration Options:**

```typescript
{
  apiKey: string;              // Your Shopify API key
  apiSecretKey: string;        // Your Shopify API secret
  apiVersion: ApiVersion;      // Shopify API version
  scopes: string[];            // OAuth scopes
  appUrl: string;              // Your app's URL
  authPathPrefix?: string;     // Auth route prefix (default: '/auth')
  sessionStorage: SessionStorage; // Session storage implementation
  distribution?: AppDistribution; // App distribution type
  future?: FutureFlags;        // Feature flags
  logger?: Logger;             // Custom logger
  billing?: BillingConfig;     // Billing configuration
  webhooks?: WebhookConfig;    // Webhook handlers
}
```

### Authentication Methods

#### `authenticate.admin(request)`
Authenticates admin requests and returns session and API clients.

```typescript
const { session, admin } = await shopify.authenticate.admin(request);
```

#### `authenticate.webhook(request)`
Authenticates and processes webhooks.

```typescript
const { topic, shop, payload } = await shopify.authenticate.webhook(request);
```

#### `authenticate.public.*`
Public API authentication methods for app proxy, checkout, etc.

### Session Storage

The library supports various session storage backends:

- **Memory** (development only)
- **PostgreSQL**
- **MySQL**
- **MongoDB**
- **Redis**
- **Prisma**
- **Convex** (see `convex-shopify-session-storage` package)
- Custom implementations

Example with a custom storage:

```typescript
import { ConvexSessionStorage } from 'convex-shopify-session-storage';
import { ConvexHttpClient } from 'convex/browser';
import { api } from './convex/_generated/api';

const convex = new ConvexHttpClient(process.env.CONVEX_URL);
const sessionStorage = new ConvexSessionStorage({ client: convex, api });

const shopify = shopifyApp({
  // ... other config
  sessionStorage,
});
```

## Advanced Usage

### Billing

```typescript
const shopify = shopifyApp({
  // ... other config
  billing: {
    'Premium Plan': {
      amount: 10.0,
      currencyCode: 'USD',
      interval: BillingInterval.Every30Days,
    },
  },
});

// In your route
const { billing } = await shopify.authenticate.admin(request);
const hasActivePayment = await billing.require({
  plans: ['Premium Plan'],
  onFailure: async () => {
    // Handle payment failure
  },
});
```

### Webhooks

```typescript
const shopify = shopifyApp({
  // ... other config
  webhooks: {
    PRODUCTS_CREATE: {
      deliveryMethod: DeliveryMethod.Http,
      callbackUrl: '/webhooks/products/create',
    },
  },
});
```

### Custom Scopes

```typescript
const { session, admin } = await shopify.authenticate.admin(request);

// Request additional scopes
await admin.scopes.request(['write_inventory']);
```

## TypeScript Support

This library is written in TypeScript and includes complete type definitions.

```typescript
import type {
  AdminContext,
  SessionContext,
  ShopifyApp
} from 'shopify-app-sveltekit/server';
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

## Migration from Remix

If you're migrating from `@shopify/shopify-app-remix`, the API is nearly identical. Main changes:

1. Import from `shopify-app-sveltekit` instead of `@shopify/shopify-app-remix`
2. Use SvelteKit's `Request` and `Response` objects
3. Use SvelteKit's routing conventions for auth callbacks

## License

MIT

## Resources

- [Shopify App Development](https://shopify.dev/docs/apps)
- [SvelteKit Documentation](https://kit.svelte.dev)
- [Shopify API Library](https://github.com/Shopify/shopify-api-js)
