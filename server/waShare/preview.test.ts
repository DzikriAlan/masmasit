import { describe, expect, it } from 'vitest';

import { fetchLinkPreview, isPrivateAddress, parseMeta, sourceFromUrl } from './preview';

describe('isPrivateAddress', () => {
  it.each(['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1'])(
    'blocks %s',
    (ip) => expect(isPrivateAddress(ip)).toBe(true)
  );
  it.each(['8.8.8.8', '104.16.0.1', '2606:4700::1'])('allows %s', (ip) => expect(isPrivateAddress(ip)).toBe(false));
});

describe('fetchLinkPreview guards', () => {
  it.each(['http://example.com', 'https://localhost/x', 'https://127.0.0.1/x', 'https://169.254.169.254/latest/meta-data', 'https://user:pw@example.com'])(
    'refuses %s',
    async (url) => expect(fetchLinkPreview(url)).rejects.toThrow()
  );
});

describe('parseMeta', () => {
  it('reads og tags in either attribute order and resolves relative images', () => {
    const html = `<head><title>Fallback</title>
      <meta property="og:title" content="Backend Engineer &amp; Go" />
      <meta content="Jakarta · Full-time" name="description">
      <meta property="og:image" content="/img/a.png"></head>`;
    expect(parseMeta(html, 'https://glints.com/id/jobs/1')).toEqual({
      title: 'Backend Engineer & Go',
      description: 'Jakarta · Full-time',
      image: 'https://glints.com/img/a.png',
    });
  });

  it('falls back to <title> and drops non-https images', () => {
    expect(parseMeta('<title>Meme lucu</title><meta property="og:image" content="http://x.test/a.png">', 'https://x.test')).toEqual({
      title: 'Meme lucu',
      description: null,
      image: null,
    });
  });
});

describe('sourceFromUrl', () => {
  it.each([
    ['https://id.linkedin.com/jobs/view/123', 'LinkedIn'],
    ['https://glints.com/id/opportunities/jobs/x/1', 'Glints'],
    ['https://www.jobstreet.co.id/id/job/1', 'JobStreet'],
    ['https://www.facebook.com/groups/x/posts/1', 'Facebook'],
    ['https://loker.example.id/a', 'loker.example.id'],
  ])('%s -> %s', (url, source) => expect(sourceFromUrl(url)).toBe(source));
});
