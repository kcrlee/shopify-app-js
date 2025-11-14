import {cronJobs} from 'convex/server';
import {internal} from './_generated/api';

/**
 * Scheduled jobs for Shopify session management
 *
 * This file defines cron jobs that run periodically to maintain
 * the session storage, such as cleaning up expired sessions.
 */

const crons = cronJobs();

/**
 * Clean up expired sessions every hour
 *
 * This job runs hourly to remove sessions that have expired,
 * keeping the database clean and performant.
 */
crons.hourly(
  'cleanup-expired-sessions',
  {hourUTC: 0}, // Run at the top of every hour
  internal.shopifySessions.cleanupExpiredSessions,
);

export default crons;
