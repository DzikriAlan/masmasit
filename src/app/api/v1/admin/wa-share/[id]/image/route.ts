import { getServerSupabase } from '@server/supabase';
import { API_ERROR_CODE, errorJson } from '@server/apiResponse';
import { withAdmin } from '@server/serverAuth';
import { safeGet } from '@server/waShare/safeFetch';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Serves a WhatsApp Sharing preview image from our own origin. Browsers with
 * strict tracker blocking (e.g. Brave Shields) refuse third-party images from
 * Lemmy / Mastodon / Bluesky CDNs, so the admin card showed broken images.
 * Only the image_url already stored on an item the caller may read (admin RLS)
 * is fetched — never a URL from the request — and through safeGet, which
 * refuses internal addresses (the URL may come from a pasted page's og:image).
 */
export const GET = async (_request: Request, { params }: { params: { id: string } }) =>
  withAdmin(async () => {
    const supabase = getServerSupabase();
    const { data } = await supabase.from('wa_share_items').select('image_url').eq('id', params.id).maybeSingle();
    const imageUrl = data?.image_url;
    if (!imageUrl) return errorJson(API_ERROR_CODE.NOT_FOUND, 'Image not found.');

    try {
      const upstream = await safeGet(imageUrl, { headers: { Accept: 'image/*' }, maxBytes: MAX_BYTES, timeoutMs: 8000 });
      const type = String(upstream.headers['content-type'] ?? '');
      if (upstream.status !== 200 || !type.startsWith('image/') || upstream.body.byteLength >= MAX_BYTES) {
        return errorJson(API_ERROR_CODE.NOT_FOUND, 'Image unavailable.');
      }
      return new Response(new Uint8Array(upstream.body), {
        headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' },
      });
    } catch {
      return errorJson(API_ERROR_CODE.NOT_FOUND, 'Image unavailable.');
    }
  });
