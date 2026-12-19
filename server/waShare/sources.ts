import { getServiceSupabase } from '@server/supabase';

import { classifyRole } from './classify';
import type { WaShareCandidate } from './types';

/**
 * Free sources only, each one an official public API or feed (checked
 * 4 Dec 2026). LinkedIn, X, Reddit and Indonesian job boards without a public
 * API are left out on purpose: no read API, a paid plan, or terms that forbid
 * scraping. Every item keeps its original link and author for attribution.
 */

const SITE_URL = 'https://www.masmasit.online';
const USER_AGENT = 'MasmasIT-WA-Share/1.0 (+https://www.masmasit.online)';
const DAY = 24 * 60 * 60 * 1000;
/** Vacancies older than this are skipped: the community only wants fresh ones. */
export const JOB_MAX_AGE_DAYS = 3;

const fetchWithTimeout = async (url: string, init: RequestInit = {}) => {
  const res = await fetch(url, {
    ...init,
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...(init.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
};
const getJson = async <T>(url: string, init?: RequestInit) => (await fetchWithTimeout(url, init)).json() as Promise<T>;

const within = (iso: string | null | undefined, days: number) => !!iso && Date.now() - new Date(iso).getTime() <= days * DAY;
const compact = (n: number) => new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const stripHtml = (html: string) =>
  html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);
// Community groups: no politics, wars or obituaries, even when they trend on tech sites.
const OFF_TOPIC = /\b(fascis\w*|nazi\w*|trump|biden|election\w*|politic\w*|genocide|israel\w*|palestin\w*|gaza|ukrain\w*|russia\w*|war|died|dies|death|obituary|rip)\b/i;
const onTopic = (text: string) => !OFF_TOPIC.test(text);
// Hacker News front page mixes in general news; keep what is about building software.
const TECH_TOPIC = /\b(software|code|coding|program\w*|developer\w*|engineer\w*|ai|llm\w*|gpt|model\w*|database\w*|postgres\w*|sql|security|vulnerab\w*|crypto\w*|rust|python|javascript|typescript|go|golang|java|kotlin|swift|react|linux|kernel|open[- ]source|api\w*|cloud|kubernetes|docker|devops|compiler\w*|browser\w*|git\w*|web\w*|startup\w*|design\w*|ux|product)\b/i;
const isImage = (url: string | null | undefined) => !!url && /\.(png|jpe?g|gif|webp)(\?|$)/i.test(url);

export interface WaShareSource {
  name: string;
  fetch: () => Promise<WaShareCandidate[]>;
}

// ---------------------------------------------------------------- jobs (Indonesia)
// LinkedIn, Glints, JobStreet and Kalibrr have no free read API; admins can
// still paste a link from them (addWaShareItem) next to these listings.

/** Open jobs posted on MasmasIT itself. */
const masmasitJobs: WaShareSource = {
  name: 'MasmasIT',
  fetch: async () => {
    const supabase = getServiceSupabase();
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from('jobs')
      .select('id, title, location, job_type, created_at, deadline, companies(name)')
      .eq('status', 'open')
      .or(`deadline.is.null,deadline.gte.${today}`)
      .gte('created_at', new Date(Date.now() - JOB_MAX_AGE_DAYS * DAY).toISOString())
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return (data ?? []).map((job) => {
      const company = (job.companies as unknown as { name: string } | null)?.name ?? null;
      return {
        kind: 'job_id' as const,
        role: classifyRole(job.title),
        title: job.title,
        summary: [company, job.location, job.job_type].filter(Boolean).join(' · ') || null,
        url: `${SITE_URL}/app/jobs/${job.id}`,
        source: 'MasmasIT',
        author: company,
        image_url: null,
        metric: null,
        // Our own listings rank above any external board.
        score: 1_000_000 + new Date(job.created_at).getTime() / 1e9,
        published_at: job.created_at,
      };
    });
  },
};

interface HimalayasJob {
  title: string;
  companyName: string;
  employmentType?: string;
  locationRestrictions?: string[];
  pubDate: number | string;
  applicationLink?: string;
  guid?: string;
}

/** Himalayas: jobs that hire in Indonesia only (no other country accepted). */
const himalayasIndonesia: WaShareSource = {
  name: 'Himalayas',
  fetch: async () => {
    const queries = ['software engineer', 'product manager', 'qa engineer', 'ui ux designer'];
    const pages = await Promise.all(
      queries.map((q) => getJson<{ jobs?: HimalayasJob[] }>(`https://himalayas.app/jobs/api/search?country=Indonesia&q=${encodeURIComponent(q)}`))
    );
    return pages.flatMap((page) => page.jobs ?? []).flatMap((job) => {
      const countries = job.locationRestrictions ?? [];
      // Indonesia only: drops multi-country remote roles. Himalayas has no
      // company HQ data, so a foreign company hiring only in Indonesia still passes.
      if (countries.length !== 1 || countries[0] !== 'Indonesia') return [];
      const published = new Date(Number(job.pubDate) * 1000).toISOString();
      const url = job.applicationLink ?? job.guid;
      if (!url || !within(published, JOB_MAX_AGE_DAYS)) return [];
      return [{
        kind: 'job_id' as const,
        role: classifyRole(job.title),
        title: job.title,
        summary: [job.companyName, 'Indonesia · Remote', job.employmentType].filter(Boolean).join(' · '),
        url,
        source: 'Himalayas',
        author: job.companyName,
        image_url: null,
        metric: null,
        score: new Date(published).getTime() / 1e9,
        published_at: published,
      }];
    });
  },
};


// ---------------------------------------------------------------- jobs (abroad)

/** Himalayas without a country filter: the only free board that covers PM and UI/UX well. */
const himalayasAbroad: WaShareSource = {
  name: 'Himalayas (global)',
  fetch: async () => {
    const queries = ['software engineer', 'product manager', 'qa engineer', 'ui ux designer'];
    const pages = await Promise.all(queries.map((q) => getJson<{ jobs?: HimalayasJob[] }>(`https://himalayas.app/jobs/api/search?q=${encodeURIComponent(q)}`)));
    return pages.flatMap((page) => page.jobs ?? []).flatMap((job) => {
      const countries = job.locationRestrictions ?? [];
      // Indonesia-only listings belong to Loker Indonesia; multi-country ones stay here.
      if (countries.length === 1 && countries[0] === 'Indonesia') return [];
      const published = new Date(Number(job.pubDate) * 1000).toISOString();
      const url = job.applicationLink ?? job.guid;
      if (!url || !within(published, JOB_MAX_AGE_DAYS)) return [];
      const where = countries.length === 0 ? 'Worldwide' : countries.length > 3 ? `${countries.length} negara` : countries.join(', ');
      return [{
        kind: 'job_intl' as const,
        role: classifyRole(job.title),
        title: job.title,
        summary: [job.companyName, `Remote (${where})`, job.employmentType].filter(Boolean).join(' · '),
        url,
        source: 'Himalayas',
        author: job.companyName,
        image_url: null,
        metric: null,
        score: new Date(published).getTime() / 1e9,
        published_at: published,
      }];
    });
  },
};

interface RemotiveJob {
  title: string;
  company_name: string;
  url: string;
  job_type: string;
  candidate_required_location: string;
  publication_date: string;
}

/** Remotive asks consumers to poll sparingly: four category calls once a day. */
const remotive: WaShareSource = {
  name: 'Remotive',
  fetch: async () => {
    const categories = ['software-dev', 'product', 'qa', 'design'];
    const pages = await Promise.all(
      categories.map((category) => getJson<{ jobs?: RemotiveJob[] }>(`https://remotive.com/api/remote-jobs?category=${category}&limit=50`))
    );
    return pages.flatMap((page) => page.jobs ?? []).flatMap((job) => {
      if (!within(job.publication_date, JOB_MAX_AGE_DAYS)) return [];
      return [{
        kind: 'job_intl' as const,
        role: classifyRole(job.title),
        title: job.title,
        summary: [job.company_name, `Remote (${job.candidate_required_location || 'Worldwide'})`].join(' · '),
        url: job.url,
        source: 'Remotive',
        author: job.company_name,
        image_url: null,
        metric: null,
        score: new Date(job.publication_date).getTime() / 1e9,
        published_at: new Date(job.publication_date).toISOString(),
      }];
    });
  },
};

interface JobicyJob {
  url: string;
  jobTitle: string;
  companyName: string;
  jobGeo: string;
  pubDate: string;
}

/** Jobicy's v2 endpoint is marked legacy but still served; same one /app/jobs uses. */
const jobicy: WaShareSource = {
  name: 'Jobicy',
  fetch: async () => {
    const page = await getJson<{ jobs?: JobicyJob[] }>('https://jobicy.com/api/v2/remote-jobs?count=100');
    return (page.jobs ?? []).flatMap((job) => {
      if (!within(job.pubDate, JOB_MAX_AGE_DAYS)) return [];
      return [{
        kind: 'job_intl' as const,
        role: classifyRole(job.jobTitle),
        title: job.jobTitle,
        summary: [job.companyName, `Remote (${job.jobGeo || 'Anywhere'})`].join(' · '),
        url: job.url,
        source: 'Jobicy',
        author: job.companyName,
        image_url: null,
        metric: null,
        score: new Date(job.pubDate).getTime() / 1e9,
        published_at: new Date(job.pubDate).toISOString(),
      }];
    });
  },
};

// ---------------------------------------------------------------- memes

interface LemmyPostView {
  post: { name: string; url?: string; thumbnail_url?: string; ap_id: string; published: string; nsfw: boolean };
  creator: { name: string };
  counts: { score: number; comments: number };
}

/** programming.dev's programmer_humor community, top of the month. */
const lemmy: WaShareSource = {
  name: 'Lemmy',
  fetch: async () => {
    const page = await getJson<{ posts?: LemmyPostView[] }>(
      'https://programming.dev/api/v3/post/list?community_name=programmer_humor&sort=TopMonth&limit=40'
    );
    return (page.posts ?? []).flatMap(({ post, creator, counts }) => {
      const image = isImage(post.url) ? post.url! : post.thumbnail_url;
      if (post.nsfw || !image || !within(post.published, 30) || !onTopic(post.name)) return [];
      return [{
        kind: 'meme' as const,
        role: null,
        title: clip(post.name, 140),
        summary: null,
        url: post.ap_id,
        source: 'Lemmy',
        author: creator.name,
        image_url: image,
        metric: `${compact(counts.score)} upvote`,
        score: counts.score,
        published_at: post.published,
      }];
    });
  },
};

interface MastodonStatus {
  url: string;
  content: string;
  created_at: string;
  sensitive: boolean;
  favourites_count: number;
  reblogs_count: number;
  account: { acct: string; display_name: string };
  media_attachments: { type: string; preview_url: string }[];
}

/** mastodon.social hashtag timelines are public: no account needed. */
const mastodon: WaShareSource = {
  name: 'Mastodon',
  fetch: async () => {
    const tags = ['programmerhumor', 'devhumor'];
    const pages = await Promise.all(tags.map((tag) => getJson<MastodonStatus[]>(`https://mastodon.social/api/v1/timelines/tag/${tag}?limit=40`)));
    return pages.flat().flatMap((status) => {
      const image = status.media_attachments.find((m) => m.type === 'image');
      if (status.sensitive || !image || !within(status.created_at, 30) || !onTopic(stripHtml(status.content))) return [];
      const score = status.favourites_count + status.reblogs_count;
      return [{
        kind: 'meme' as const,
        role: null,
        title: clip(stripHtml(status.content).replace(/#\w+/g, '').replace(/\s+/g, ' ').trim() || `Meme dari @${status.account.acct}`, 140),
        summary: null,
        url: status.url,
        source: 'Mastodon',
        author: `@${status.account.acct}`,
        image_url: image.preview_url,
        metric: `${compact(score)} suka & boost`,
        score,
        published_at: status.created_at,
      }];
    });
  },
};

interface BlueskyPost {
  uri: string;
  author: { handle: string };
  record: { text?: string; createdAt: string };
  embed?: { $type: string; images?: { thumb: string }[] };
  likeCount?: number;
  repostCount?: number;
}

/** Bluesky search needs a login (403 without one); skipped when no account is set. */
const bluesky: WaShareSource = {
  name: 'Bluesky',
  fetch: async () => {
    const identifier = process.env.BLUESKY_HANDLE;
    const password = process.env.BLUESKY_APP_PASSWORD;
    if (!identifier || !password) return [];
    const session = await getJson<{ accessJwt: string }>('https://bsky.social/xrpc/com.atproto.server.createSession', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    const since = new Date(Date.now() - 30 * DAY).toISOString();
    const page = await getJson<{ posts?: BlueskyPost[] }>(
      `https://bsky.social/xrpc/app.bsky.feed.searchPosts?q=${encodeURIComponent('#programmerhumor')}&sort=top&since=${since}&limit=40`,
      { headers: { Authorization: `Bearer ${session.accessJwt}` } }
    );
    return (page.posts ?? []).flatMap((post) => {
      const image = post.embed?.images?.[0]?.thumb;
      if (!image || !onTopic(post.record.text ?? '')) return [];
      const rkey = post.uri.split('/').pop();
      const score = (post.likeCount ?? 0) + (post.repostCount ?? 0);
      return [{
        kind: 'meme' as const,
        role: null,
        title: clip((post.record.text ?? '').replace(/#\w+/g, '').replace(/\s+/g, ' ').trim() || `Meme dari @${post.author.handle}`, 140),
        summary: null,
        url: `https://bsky.app/profile/${post.author.handle}/post/${rkey}`,
        source: 'Bluesky',
        author: `@${post.author.handle}`,
        image_url: image,
        metric: `${compact(score)} suka & repost`,
        score,
        published_at: post.record.createdAt,
      }];
    });
  },
};

// ---------------------------------------------------------------- knowledge

interface HnHit {
  objectID: string;
  title: string;
  url: string | null;
  author: string;
  points: number;
  num_comments: number;
  created_at: string;
}

/** Hacker News (Algolia API): stories from the last 7 days with real traction. */
const hackerNews: WaShareSource = {
  name: 'Hacker News',
  fetch: async () => {
    const since = Math.floor((Date.now() - 7 * DAY) / 1000);
    const page = await getJson<{ hits?: HnHit[] }>(
      `https://hn.algolia.com/api/v1/search?tags=story&numericFilters=created_at_i>${since},points>150&hitsPerPage=40`
    );
    return (page.hits ?? []).filter((hit) => TECH_TOPIC.test(hit.title) && onTopic(hit.title)).map((hit) => ({
      kind: 'knowledge' as const,
      role: null,
      title: hit.title,
      summary: null,
      url: hit.url ?? `https://news.ycombinator.com/item?id=${hit.objectID}`,
      source: 'Hacker News',
      author: hit.author,
      image_url: null,
      metric: `${compact(hit.points)} poin · ${compact(hit.num_comments)} komentar`,
      score: hit.points,
      published_at: hit.created_at,
    }));
  },
};

interface DevToArticle {
  title: string;
  description: string;
  url: string;
  cover_image: string | null;
  positive_reactions_count: number;
  published_at: string;
  user: { name: string };
}

/** dev.to: top articles of the week. */
const devTo: WaShareSource = {
  name: 'dev.to',
  fetch: async () => {
    const articles = await getJson<DevToArticle[]>('https://dev.to/api/articles?top=7&per_page=30');
    return articles.filter((article) => onTopic(article.title)).map((article) => ({
      kind: 'knowledge' as const,
      role: null,
      title: article.title,
      summary: article.description ? clip(article.description, 200) : null,
      url: article.url,
      source: 'dev.to',
      author: article.user.name,
      image_url: article.cover_image,
      metric: `${compact(article.positive_reactions_count)} reaksi`,
      score: article.positive_reactions_count,
      published_at: article.published_at,
    }));
  },
};

/** Medium tag feed (RSS): no engagement numbers, so newest first. */
const medium: WaShareSource = {
  name: 'Medium',
  fetch: async () => {
    const xml = await (await fetchWithTimeout('https://medium.com/feed/tag/software-engineering', { headers: { Accept: 'application/rss+xml' } })).text();
    const items = xml.split('<item>').slice(1, 21);
    const field = (item: string, tag: string) => {
      const match = item.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`));
      return match ? match[1].trim() : '';
    };
    return items.flatMap((item) => {
      const title = stripHtml(field(item, 'title'));
      const link = field(item, 'link').split('?')[0];
      const published = field(item, 'pubDate');
      if (!title || !link || !within(published, 7) || !onTopic(title)) return [];
      return [{
        kind: 'knowledge' as const,
        role: null,
        title,
        summary: null,
        url: link,
        source: 'Medium',
        author: stripHtml(field(item, 'dc:creator')) || null,
        image_url: null,
        metric: null,
        score: new Date(published).getTime() / 1e12,
        published_at: new Date(published).toISOString(),
      }];
    });
  },
};

export const WA_SHARE_SOURCES: WaShareSource[] = [masmasitJobs, himalayasIndonesia, himalayasAbroad, remotive, jobicy, lemmy, mastodon, bluesky, hackerNews, devTo, medium];
