# `@shopify/shopify-app-sveltekit`

<!-- ![Build Status]() -->

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE.md)
[![npm version](https://badge.fury.io/js/%40shopify%2Fshopify-app-sveltekit.svg)](https://badge.fury.io/js/%40shopify%2Fshopify-app-sveltekit)

This package makes it easy to use [SvelteKit](https://kit.svelte.dev/) to build Shopify apps.

## Getting started

To use this package in your SvelteKit app:

1. Install the package:
```bash
npm install @shopify/shopify-app-sveltekit
# or
pnpm add @shopify/shopify-app-sveltekit
```

2. Create a `shopify.server.ts` file in your `src/lib` directory:

```ts
// src/lib/shopify.server.ts
import '@shopify/shopify-app-sveltekit/adapters/node';
import {
  ApiVersion,
  AppDistribution,
  LogSeverity,
  shopifyApp
} from '@shopify/shopify-app-sveltekit/server';
import { MemorySessionStorage } from '@shopify/shopify-app-session-storage-memory';
import {
  SHOPIFY_API_KEY,
  SHOPIFY_API_SECRET,
  SHOPIFY_APP_URL,
  SCOPES
} from '$env/static/private';

const shopify = shopifyApp({
  apiKey: SHOPIFY_API_KEY,
  apiSecretKey: SHOPIFY_API_SECRET || '',
  apiVersion: ApiVersion.January25,
  scopes: SCOPES?.split(','),
  appUrl: SHOPIFY_APP_URL || '',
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
export const apiVersion = ApiVersion.January25;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;
```

## Resources

Getting started:

- [SvelteKit docs](https://kit.svelte.dev/docs)
- [Build a Shopify app](https://shopify.dev/docs/apps/build/build)
- [shopify-app-sveltekit documentation](https://shopify.dev/docs/api/shopify-app-sveltekit)

Shopify:

- [Intro to Shopify apps](https://shopify.dev/docs/apps/getting-started)
- [Shopify App SvelteKit docs](https://shopify.dev/docs/api/shopify-app-sveltekit)
- [Shopify CLI](https://shopify.dev/docs/apps/tools/cli)
- [Shopify App Bridge](https://shopify.dev/docs/api/app-bridge-library)
- [Polaris Web Components](https://shopify.dev/docs/api/app-home/using-polaris-components)
- [App extensions](https://shopify.dev/docs/apps/app-extensions/list)
- [Shopify Functions](https://shopify.dev/docs/api/functions)

## Testing your app

This package exports a helper method through `@shopify/shopify-app-sveltekit/test-helpers` to simplify testing: `testConfig()`. This method can be used to pass dummy configuration properties to `shopifyApp()`.

If your testing framework supports setting environment variables, we recommend using an environment variable, for example "SHOPIFY_TESTING" to replace your default config with the config returned from `testConfig()`.

```ts
// src/lib/shopify.server.ts
import { testConfig } from "@shopify/shopify-app-sveltekit/test-helpers";
...
const config = {
  ...
};

if (process.env.SHOPIFY_TESTING) {
  Object.assign(config, testConfig());
}

const shopify = shopifyApp(config);
...
```

`testConfig()` accepts a config object as an optional parameter. The config values provided override the default config values returned by `testConfig()`. This is especially useful for integration testing and end-to-end testing to ensure `shopifyApp()` reads the sessions from the development database.

```ts
// src/lib/shopify.server.ts
import { testConfig } from "@shopify/shopify-app-sveltekit/test-helpers";
...
const sessionStorage = new PrismaSessionStorage(prisma);
const config = {
  ...
  sessionStorage,
  ...
};

if (process.env.SHOPIFY_TESTING) {
  Object.assign(config, testConfig());
}

if (process.env.SHOPIFY_TESTING === "e2e") {
  Object.assign(config, testConfig({ sessionStorage }));
}
...
```
