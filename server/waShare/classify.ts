import { createHash } from 'node:crypto';

import type { WaShareCandidate, WaShareKind, WaShareQuota, WaShareRole } from './types';

// Order matters: "QA Engineer" and "Product Designer" also match the generic
// engineer/product patterns further down.
const ROLE_PATTERNS: [WaShareRole, RegExp][] = [
  ['qa', /\b(qa|q\.a\.|quality assurance|quality engineer|test(?:ing)? engineer|sdet|software tester|tester|test automation)\b/i],
  ['ux', /\b(ui|ux|ui\/ux|ux\/ui|product designer|user experience|interaction designer|visual designer|web designer)\b/i],
  ['pm', /\b(product manager|product owner|product lead|head of product|group product manager)\b/i],
  ['se', /\b((software|backend|back-end|back end|frontend|front-end|front end|full[- ]?stack|mobile|android|ios|web|platform|devops|cloud|data|machine learning|ml|ai|golang|go|java|python|react|node(?:\.js)?|php|laravel|flutter|\.net|rust|ruby)\s+(engineer|developer)|developer|programmer|software engineering|site reliability engineer|sre)\b/i],
];

/** Maps a job title to one of the four roles, or null when it is none of them. */
export const classifyRole = (title: string): WaShareRole | null => {
  if (/\b(sales|marketing|recruit|account executive|customer|support|copywriter|instructor|teacher)\b/i.test(title)) return null;
  for (const [role, pattern] of ROLE_PATTERNS) if (pattern.test(title)) return role;
  return null;
};

/** Same link with tracking parameters, case and trailing slash removed. */
export const normalizeUrl = (raw: string) => {
  try {
    const url = new URL(raw);
    url.hash = '';
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    Array.from(url.searchParams.keys()).forEach((key) => {
      if (/^(utm_|ref$|ref_|source$|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
    });
    return url.toString().replace(/\/$/, '');
  } catch {
    return raw.trim();
  }
};

export const urlHash = (url: string) => createHash('sha256').update(normalizeUrl(url)).digest('hex');

/**
 * Picks what one run stores for a kind: highest score first, a role quota for
 * jobs (a short role is topped up with software engineers), and an even spread
 * across sources for memes and knowledge so one site does not fill a tab.
 */
export const pickForKind = (kind: WaShareKind, candidates: WaShareCandidate[], quota: WaShareQuota, skipHashes: Set<string>) => {
  const seen = new Set<string>();
  const fresh = candidates
    .filter((c) => c.kind === kind)
    .sort((a, b) => b.score - a.score)
    .filter((c) => {
      const hash = urlHash(c.url);
      if (skipHashes.has(hash) || seen.has(hash)) return false;
      seen.add(hash);
      return true;
    });

  if (kind === 'job_id' || kind === 'job_intl') {
    const perRole = quota[kind];
    const total = Object.values(perRole).reduce((sum, n) => sum + n, 0);
    const picked: WaShareCandidate[] = [];
    (Object.keys(perRole) as WaShareRole[]).forEach((role) => {
      picked.push(...fresh.filter((c) => c.role === role).slice(0, perRole[role]));
    });
    const topUp = fresh.filter((c) => !picked.includes(c) && c.role === 'se');
    return [...picked, ...topUp].slice(0, total);
  }

  const limit = quota[kind];
  const bySource = new Map<string, WaShareCandidate[]>();
  fresh.forEach((c) => bySource.set(c.source, [...(bySource.get(c.source) ?? []), c]));
  const picked: WaShareCandidate[] = [];
  const lists = Array.from(bySource.values());
  while (picked.length < limit && lists.some((list) => list.length)) {
    for (const list of lists) {
      const next = list.shift();
      if (next && picked.length < limit) picked.push(next);
    }
  }
  return picked;
};
