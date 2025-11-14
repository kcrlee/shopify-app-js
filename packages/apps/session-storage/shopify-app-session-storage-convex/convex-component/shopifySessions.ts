import {mutation, query} from './_generated/server';
import {v} from 'convex/values';

/**
 * Session data validator for storing sessions
 */
const sessionDataValidator = v.object({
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
});

/**
 * Store or update a Shopify session
 *
 * If a session with the same ID already exists, it will be updated.
 * Otherwise, a new session will be created.
 */
export const storeSession = mutation({
  args: sessionDataValidator,
  handler: async (ctx, sessionData) => {
    // Check if session already exists
    const existing = await ctx.db
      .query('shopifySessions')
      .withIndex('by_id', (q) => q.eq('id', sessionData.id))
      .first();

    if (existing) {
      // Update existing session
      await ctx.db.patch(existing._id, sessionData);
    } else {
      // Create new session
      await ctx.db.insert('shopifySessions', sessionData);
    }

    return true;
  },
});

/**
 * Load a Shopify session by ID
 */
export const loadSession = query({
  args: {id: v.string()},
  handler: async (ctx, {id}) => {
    const session = await ctx.db
      .query('shopifySessions')
      .withIndex('by_id', (q) => q.eq('id', id))
      .first();

    if (!session) {
      return null;
    }

    // Return session without internal Convex fields
    const {_id, _creationTime, ...sessionData} = session;
    return sessionData;
  },
});

/**
 * Delete a Shopify session by ID
 */
export const deleteSession = mutation({
  args: {id: v.string()},
  handler: async (ctx, {id}) => {
    const session = await ctx.db
      .query('shopifySessions')
      .withIndex('by_id', (q) => q.eq('id', id))
      .first();

    if (session) {
      await ctx.db.delete(session._id);
    }

    return true;
  },
});

/**
 * Delete multiple Shopify sessions by their IDs
 */
export const deleteSessions = mutation({
  args: {ids: v.array(v.string())},
  handler: async (ctx, {ids}) => {
    for (const id of ids) {
      const session = await ctx.db
        .query('shopifySessions')
        .withIndex('by_id', (q) => q.eq('id', id))
        .first();

      if (session) {
        await ctx.db.delete(session._id);
      }
    }

    return true;
  },
});

/**
 * Find all sessions for a specific shop
 */
export const findSessionsByShop = query({
  args: {shop: v.string()},
  handler: async (ctx, {shop}) => {
    const sessions = await ctx.db
      .query('shopifySessions')
      .withIndex('by_shop', (q) => q.eq('shop', shop))
      .collect();

    // Return sessions without internal Convex fields
    return sessions.map(({_id, _creationTime, ...sessionData}) => sessionData);
  },
});

/**
 * Get the online session for a shop (if it exists)
 *
 * This is useful for getting the current user's session.
 */
export const getOnlineSession = query({
  args: {shop: v.string()},
  handler: async (ctx, {shop}) => {
    const session = await ctx.db
      .query('shopifySessions')
      .withIndex('by_shop_and_online', (q) =>
        q.eq('shop', shop).eq('isOnline', true),
      )
      .first();

    if (!session) {
      return null;
    }

    const {_id, _creationTime, ...sessionData} = session;
    return sessionData;
  },
});

/**
 * Get the offline session for a shop (if it exists)
 *
 * This is useful for background jobs and webhooks.
 */
export const getOfflineSession = query({
  args: {shop: v.string()},
  handler: async (ctx, {shop}) => {
    const session = await ctx.db
      .query('shopifySessions')
      .withIndex('by_shop_and_online', (q) =>
        q.eq('shop', shop).eq('isOnline', false),
      )
      .first();

    if (!session) {
      return null;
    }

    const {_id, _creationTime, ...sessionData} = session;
    return sessionData;
  },
});

/**
 * Clean up expired sessions
 *
 * This should be called periodically (e.g., via a Convex cron job)
 * to remove sessions that have expired.
 */
export const cleanupExpiredSessions = mutation({
  args: {},
  handler: async (ctx) => {
    const now = new Date().toISOString();
    const allSessions = await ctx.db.query('shopifySessions').collect();

    let deletedCount = 0;

    for (const session of allSessions) {
      if (session.expires && session.expires < now) {
        await ctx.db.delete(session._id);
        deletedCount++;
      }
    }

    return {deletedCount};
  },
});
