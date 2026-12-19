import { safeGet } from './safeFetch';

export { isPrivateAddress } from './safeFetch';

/**
 * Title / description / image of a link an admin pasted (Open Graph tags, the
 * same data WhatsApp uses for its own link preview). Many sites refuse
 * automated requests (Facebook asks for a login, LinkedIn answers 999), so a
 * failure is normal: the admin then types the title.
 *
 * The URL comes from a user, so only public https hosts are fetched, every
 * redirect is re-checked, and the body is capped — no access to internal
 * addresses (SSRF).
 */

export interface LinkPreview {
  title: string | null;
  description: string | null;
  image: string | null;
}

const decode = (text: string) =>
  text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).trim();

/** Reads og:/twitter: meta tags (either attribute order) and <title>. */
export const parseMeta = (html: string, baseUrl: string): LinkPreview => {
  const meta = (names: string[]) => {
    for (const name of names) {
      const re = [
        new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i'),
        new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${name}["']`, 'i'),
      ];
      for (const r of re) {
        const m = html.match(r);
        if (m?.[1]?.trim()) return decode(m[1]);
      }
    }
    return null;
  };
  const titleTag = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
  const image = meta(['og:image:secure_url', 'og:image', 'twitter:image']);
  let absoluteImage: string | null = null;
  if (image) {
    try {
      absoluteImage = new URL(image, baseUrl).toString();
    } catch {
      absoluteImage = null;
    }
  }
  return {
    title: meta(['og:title', 'twitter:title']) ?? (titleTag ? decode(titleTag) || null : null),
    description: meta(['og:description', 'twitter:description', 'description']),
    image: absoluteImage && absoluteImage.startsWith('https://') ? absoluteImage : null,
  };
};

export const fetchLinkPreview = async (raw: string): Promise<LinkPreview> => {
  // Only the <head> matters: stop reading once it closes (or at 1 MB).
  const res = await safeGet(raw, {
    headers: { Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'id,en;q=0.8' },
    stopAt: /<\/head>/i,
  });
  if (res.status < 200 || res.status >= 300 || !String(res.headers['content-type'] ?? '').includes('html')) throw new Error(`HTTP ${res.status}`);
  return parseMeta(res.body.toString('utf8'), res.url);
};

const SOURCE_BY_HOST: [RegExp, string][] = [
  [/(^|\.)linkedin\.com$/, 'LinkedIn'],
  [/(^|\.)glints\.com$/, 'Glints'],
  [/(^|\.)jobstreet\.(co\.id|com)$/, 'JobStreet'],
  [/(^|\.)kalibrr\.(com|id)$/, 'Kalibrr'],
  [/(^|\.)dealls\.com$/, 'Dealls'],
  [/(^|\.)karir\.com$/, 'Karir.com'],
  [/(^|\.)techinasia\.com$/, 'Tech in Asia'],
  [/(^|\.)indeed\.com$/, 'Indeed'],
  [/(^|\.)(facebook\.com|fb\.com|fb\.watch)$/, 'Facebook'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)tiktok\.com$/, 'TikTok'],
  [/(^|\.)(x\.com|twitter\.com)$/, 'X'],
  [/(^|\.)threads\.(net|com)$/, 'Threads'],
];

/** "LinkedIn", "Glints", … or the bare host for anything else. */
export const sourceFromUrl = (raw: string) => {
  const host = new URL(raw).hostname.toLowerCase().replace(/^www\./, '');
  return SOURCE_BY_HOST.find(([re]) => re.test(host))?.[1] ?? host;
};
