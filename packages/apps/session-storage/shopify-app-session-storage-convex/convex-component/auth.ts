import {query, mutation} from './_generated/server';
import {v} from 'convex/values';
import {Id} from './_generated/dataModel';

/**
 * Authentication integration for Shopify sessions with Convex
 *
 * This module provides functions to integrate Shopify OAuth sessions
 * with Convex's authentication system, allowing you to use Shopify
 * session tokens to authenticate Convex queries and mutations.
 */

/**
 * Verify a Shopify session token and return the associated session data
 *
 * This function can be used in Convex queries and mutations to authenticate
 * requests using Shopify session tokens.
 *
 * @example
 * ```typescript
 * import { verifyShopifySession } from './auth';
 *
 * export const myProtectedQuery = query({
 *   args: { sessionToken: v.string() },
 *   handler: async (ctx, { sessionToken }) => {
 *     const session = await verifyShopifySession(ctx, sessionToken);
 *     if (!session) {
 *       throw new Error('Invalid session');
 *     }
 *     // Use session data...
 *   },
 * });
 * ```
 */
export const verifyShopifySession = query({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, {sessionToken}) => {
    // In a real implementation, you would:
    // 1. Decode and verify the JWT session token
    // 2. Extract the shop and user information
    // 3. Look up the corresponding session in the database
    // 4. Verify the session is not expired
    // 5. Return the session data

    // For now, this is a placeholder that looks up by session ID
    // You should implement proper JWT verification here
    const session = await ctx.db
      .query('shopifySessions')
      .withIndex('by_id', (q) => q.eq('id', sessionToken))
      .first();

    if (!session) {
      return null;
    }

    // Check if session is expired
    if (session.expires) {
      const expiryDate = new Date(session.expires);
      if (expiryDate < new Date()) {
        return null;
      }
    }

    const {_id, _creationTime, ...sessionData} = session;
    return sessionData;
  },
});

/**
 * Create a Convex auth identity from a Shopify session
 *
 * This mutation can be called after successful Shopify OAuth to create
 * or update a Convex user identity linked to the Shopify session.
 */
export const createOrUpdateShopifyIdentity = mutation({
  args: {
    sessionId: v.string(),
  },
  handler: async (ctx, {sessionId}) => {
    const session = await ctx.db
      .query('shopifySessions')
      .withIndex('by_id', (q) => q.eq('id', sessionId))
      .first();

    if (!session) {
      throw new Error('Session not found');
    }

    // Here you would integrate with Convex's auth system
    // This is a placeholder for demonstration
    return {
      shop: session.shop,
      userId: session.userId,
      isOnline: session.isOnline,
    };
  },
});

/**
 * Get the current authenticated Shopify shop from the context
 *
 * This is a helper that can be used in queries/mutations to get
 * the authenticated shop information.
 */
export const getCurrentShop = query({
  args: {
    sessionId: v.string(),
  },
  handler: async (ctx, {sessionId}) => {
    const session = await ctx.db
      .query('shopifySessions')
      .withIndex('by_id', (q) => q.eq('id', sessionId))
      .first();

    if (!session) {
      return null;
    }

    return {
      shop: session.shop,
      isOnline: session.isOnline,
      scope: session.scope,
    };
  },
});

/**
 * Check if a session has a specific scope
 */
export const hasScope = query({
  args: {
    sessionId: v.string(),
    requiredScope: v.string(),
  },
  handler: async (ctx, {sessionId, requiredScope}) => {
    const session = await ctx.db
      .query('shopifySessions')
      .withIndex('by_id', (q) => q.eq('id', sessionId))
      .first();

    if (!session || !session.scope) {
      return false;
    }

    const scopes = session.scope.split(',').map((s) => s.trim());
    return scopes.includes(requiredScope);
  },
});

/**
 * Refresh session expiration time
 *
 * This can be called to extend the session lifetime when the user is active.
 */
export const refreshSession = mutation({
  args: {
    sessionId: v.string(),
    newExpiry: v.string(), // ISO date string
  },
  handler: async (ctx, {sessionId, newExpiry}) => {
    const session = await ctx.db
      .query('shopifySessions')
      .withIndex('by_id', (q) => q.eq('id', sessionId))
      .first();

    if (!session) {
      throw new Error('Session not found');
    }

    await ctx.db.patch(session._id, {
      expires: newExpiry,
    });

    return true;
  },
});
