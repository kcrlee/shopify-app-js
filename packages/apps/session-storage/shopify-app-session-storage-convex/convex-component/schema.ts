import {defineSchema, defineTable} from 'convex/server';
import {v} from 'convex/values';

/**
 * Schema for Shopify session storage in Convex
 *
 * This schema defines the structure for storing Shopify OAuth sessions,
 * including both online and offline access tokens.
 */
export default defineSchema({
  shopifySessions: defineTable({
    // Core session fields
    id: v.string(), // Session ID (unique identifier)
    shop: v.string(), // Shop domain (e.g., 'example.myshopify.com')
    state: v.string(), // OAuth state parameter
    isOnline: v.boolean(), // Whether this is an online access token

    // Optional fields
    scope: v.optional(v.string()), // Granted scopes
    expires: v.optional(v.string()), // Expiration timestamp (ISO string)
    accessToken: v.optional(v.string()), // Shopify access token

    // Online access token user information
    userId: v.optional(v.string()), // Associated user ID
    firstName: v.optional(v.string()), // User's first name
    lastName: v.optional(v.string()), // User's last name
    email: v.optional(v.string()), // User's email
    locale: v.optional(v.string()), // User's locale
    emailVerified: v.optional(v.boolean()), // Email verification status
    accountOwner: v.optional(v.boolean()), // Whether user is account owner
    collaborator: v.optional(v.boolean()), // Whether user is a collaborator
  })
    .index('by_id', ['id']) // Primary index for session lookup
    .index('by_shop', ['shop']) // Index for finding all sessions for a shop
    .index('by_shop_and_online', ['shop', 'isOnline']), // Index for finding online/offline sessions per shop
});
