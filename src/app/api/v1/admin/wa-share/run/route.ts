import { timingSafeEqual } from 'node:crypto';

import { successJson, failureJson } from '@server/apiResponse';
import { withAdmin } from '@server/serverAuth';
import { runWaShare } from '@server/waShare/runService';

export const dynamic = 'force-dynamic';
// Ten sources are fetched in parallel with an 8 s cap each; leave headroom.
export const maxDuration = 60;

const fromCron = (request: Request) => {
  const secret = process.env.WA_SHARE_CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
};

/**
 * Refreshes the WhatsApp Sharing card. Called daily by pg_cron through pg_net
 * (migration 044) with the shared secret, or by an admin's "Ambil ulang".
 */
export const POST = async (request: Request) => {
  if (fromCron(request)) {
    try {
      return successJson(await runWaShare('cron'), 'WhatsApp sharing refreshed');
    } catch (error) {
      return failureJson(error);
    }
  }
  return withAdmin(async (ctx) => {
    try {
      return successJson(await runWaShare('manual', ctx.user.id), 'WhatsApp sharing refreshed');
    } catch (error) {
      return failureJson(error);
    }
  });
};
