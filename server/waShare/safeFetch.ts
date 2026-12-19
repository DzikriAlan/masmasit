import { lookup as dnsLookup } from 'node:dns';
import { request } from 'node:https';
import type { LookupAddress } from 'node:dns';
import type { IncomingHttpHeaders } from 'node:http';
import { isIP } from 'node:net';

/**
 * GET for URLs that come from outside (links pasted by an admin, og:image of
 * those pages). The DNS lookup of the connection itself drops private,
 * loopback and link-local addresses, so a host that resolves to an internal
 * address cannot be reached even through a redirect (no check-then-connect
 * gap). https only, capped size and time.
 */

/** Loopback, private, link-local, CGNAT, multicast and other non-public ranges. */
export const isPrivateAddress = (address: string): boolean => {
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19));
  }
  const ip = address.toLowerCase();
  if (ip.startsWith('::ffff:')) return isPrivateAddress(ip.slice(7));
  return ip === '::' || ip === '::1' || /^f[cd]/.test(ip) || /^fe[89ab]/.test(ip) || ip.startsWith('ff');
};

type LookupCallback = (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void;

const publicLookup = (hostname: string, options: { all?: boolean }, callback: LookupCallback) => {
  dnsLookup(hostname, { all: true }, (err, addresses) => {
    if (err) return callback(err, '');
    const allowed = addresses.filter((a) => !isPrivateAddress(a.address));
    if (!allowed.length) return callback(Object.assign(new Error('Host tidak diizinkan'), { code: 'EBLOCKED' }), '');
    if (options.all) return callback(null, allowed);
    return callback(null, allowed[0].address, allowed[0].family);
  });
};

export interface SafeResponse {
  status: number;
  headers: IncomingHttpHeaders;
  body: Buffer;
  url: string;
}

const assertAllowedUrl = (raw: string) => {
  const url = new URL(raw);
  if (url.protocol !== 'https:') throw new Error('Hanya link https');
  if (url.username || url.password) throw new Error('Link tidak valid');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) throw new Error('Host tidak diizinkan');
  if (isIP(host) && isPrivateAddress(host)) throw new Error('Host tidak diizinkan');
  return url;
};

const getOnce = (url: URL, headers: Record<string, string>, maxBytes: number, timeoutMs: number, stopAt?: RegExp) =>
  new Promise<SafeResponse>((resolve, reject) => {
    const req = request(url, { method: 'GET', headers, lookup: publicLookup as never, timeout: timeoutMs }, (res) => {
      const chunks: Buffer[] = [];
      let size = 0;
      const finish = () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks), url: url.toString() });
      if ((res.statusCode ?? 0) >= 300 && (res.statusCode ?? 0) < 400) {
        res.resume();
        return finish();
      }
      res.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > maxBytes) {
          req.destroy();
          return finish();
        }
        chunks.push(chunk);
        if (stopAt && stopAt.test(chunk.toString('latin1'))) {
          req.destroy();
          finish();
        }
      });
      res.on('end', finish);
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('Timeout')));
    req.on('error', reject);
    req.end();
  });

/** Follows up to 3 redirects; every hop goes through the same checks. */
export const safeGet = async (
  raw: string,
  { headers = {}, maxBytes = 1024 * 1024, timeoutMs = 6000, stopAt }: { headers?: Record<string, string>; maxBytes?: number; timeoutMs?: number; stopAt?: RegExp } = {}
): Promise<SafeResponse> => {
  let url = assertAllowedUrl(raw);
  for (let hop = 0; hop <= 3; hop += 1) {
    const res = await getOnce(url, { 'User-Agent': 'MasmasIT-WA-Share/1.0 (+https://www.masmasit.online)', ...headers }, maxBytes, timeoutMs, stopAt);
    const location = res.headers.location;
    if (res.status >= 300 && res.status < 400 && location) {
      url = assertAllowedUrl(new URL(location, url).toString());
      continue;
    }
    return res;
  }
  throw new Error('Terlalu banyak redirect');
};
