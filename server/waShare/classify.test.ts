import { describe, expect, it } from 'vitest';

import { classifyRole, normalizeUrl, pickForKind, urlHash } from './classify';
import { DEFAULT_WA_SHARE_QUOTA, type WaShareCandidate } from './types';

describe('classifyRole', () => {
  it.each([
    ['Senior Backend Engineer (Go)', 'se'],
    ['Full-Stack Developer', 'se'],
    ['Software Engineering Expert', 'se'],
    ['Product Manager - AI Neobank App', 'pm'],
    ['Senior Software QA Engineer (Manual Test)', 'qa'],
    ['QA Analyst', 'qa'],
    ['UI/UX', 'ux'],
    ['Product Designer (UI/UX)', 'ux'],
  ])('%s -> %s', (title, role) => expect(classifyRole(title)).toBe(role));

  it.each(['Senior SCADA Engineer', 'Sales Engineer', 'Golang Instructor', 'Freelance Copywriter', 'Customer Support Specialist'])(
    'ignores %s',
    (title) => expect(classifyRole(title)).toBeNull()
  );
});

describe('normalizeUrl / urlHash', () => {
  it('treats tracking params, www, case and trailing slash as the same link', () => {
    const a = 'https://WWW.Example.com/jobs/1/?utm_source=x&ref=abc';
    const b = 'https://example.com/jobs/1';
    expect(normalizeUrl(a)).toBe(b);
    expect(urlHash(a)).toBe(urlHash(b));
  });

  it('keeps meaningful query params', () => {
    expect(urlHash('https://news.ycombinator.com/item?id=1')).not.toBe(urlHash('https://news.ycombinator.com/item?id=2'));
  });
});

const job = (title: string, role: WaShareCandidate['role'], score: number, url = `https://x.test/${title}`): WaShareCandidate => ({
  kind: 'job_id', role, title, summary: null, url, source: 'Test', author: null, image_url: null, metric: null, score, published_at: null,
});

describe('pickForKind', () => {
  it('fills the role quota and tops up a missing role with software engineers', () => {
    const candidates = [job('se1', 'se', 5), job('se2', 'se', 4), job('se3', 'se', 3), job('pm1', 'pm', 9), job('qa1', 'qa', 1)];
    const picked = pickForKind('job_id', candidates, DEFAULT_WA_SHARE_QUOTA, new Set());
    expect(picked.map((c) => c.title)).toEqual(['se1', 'se2', 'pm1', 'qa1', 'se3']);
  });

  it('skips links that were already shared and duplicates within a run', () => {
    const shared = job('old', 'se', 10, 'https://x.test/same');
    const dup = job('dup', 'se', 9, 'https://www.x.test/same/?utm_source=a');
    const picked = pickForKind('job_id', [shared, dup, job('new', 'se', 1)], DEFAULT_WA_SHARE_QUOTA, new Set([urlHash(shared.url)]));
    expect(picked.map((c) => c.title)).toEqual(['new']);
  });

  it('spreads memes across sources', () => {
    const meme = (source: string, score: number): WaShareCandidate => ({ ...job(`${source}${score}`, null, score), kind: 'meme', source });
    const picked = pickForKind('meme', [meme('Lemmy', 100), meme('Lemmy', 90), meme('Lemmy', 80), meme('Mastodon', 5)], DEFAULT_WA_SHARE_QUOTA, new Set());
    expect(picked.map((c) => c.source)).toEqual(['Lemmy', 'Mastodon', 'Lemmy']);
  });
});
