// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import handler from '../netlify/functions/unsplash.js';

const call = (qs = '', method = 'GET') =>
  handler(new Request(`http://localhost/api/unsplash${qs}`, { method }));

const upstreamOk = (results) =>
  Promise.resolve(new Response(JSON.stringify({ results }), { status: 200 }));

describe('unsplash function', () => {
  beforeEach(() => {
    process.env.UNSPLASH_ACCESS_KEY = 'test-key';
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.UNSPLASH_ACCESS_KEY;
  });

  it('rejects non-GET requests', async () => {
    expect((await call('?query=bear', 'POST')).status).toBe(405);
  });

  it.each(['', '?query=', '?query=%20%20', '?query=a%26b%3Dc', `?query=${'x'.repeat(41)}`])(
    'rejects an empty or unsafe query (%s)',
    async (qs) => {
      expect((await call(qs)).status).toBe(400);
      expect(fetch).not.toHaveBeenCalled();
    }
  );

  it('reports a missing key without calling Unsplash', async () => {
    delete process.env.UNSPLASH_ACCESS_KEY;
    const res = await call('?query=bear');
    expect(res.status).toBe(500);
    expect((await res.json()).error).toMatch(/not configured/i);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('returns only the fields the app needs, and makes them cacheable', async () => {
    fetch.mockReturnValue(
      upstreamOk([
        {
          id: 'secret-id',
          alt_description: 'a bear',
          urls: { small: 'https://img/small.jpg', full: 'https://img/full.jpg' },
          user: { name: 'Someone' },
        },
      ])
    );
    const res = await call('?query=bear&page=2');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      results: [{ alt_description: 'a bear', urls: { small: 'https://img/small.jpg' }, credit: null }],
    });
    expect(res.headers.get('Netlify-CDN-Cache-Control')).toMatch(/s-maxage=86400/);
  });

  it('sends the key in a header, not in the URL', async () => {
    fetch.mockImplementation(() => upstreamOk([]));
    await call('?query=bear');
    const [url, options] = fetch.mock.calls[0];
    expect(url).not.toContain('test-key');
    expect(options.headers.Authorization).toBe('Client-ID test-key');
  });

  it.each([
    ['?query=bear&page=99', '10'],
    ['?query=bear&page=0', '1'],
    ['?query=bear&page=abc', '1'],
    ['?query=bear', '1'],
  ])('keeps the page in range (%s)', async (qs, expected) => {
    fetch.mockImplementation(() => upstreamOk([]));
    await call(qs);
    expect(new URL(fetch.mock.calls[0][0]).searchParams.get('page')).toBe(expected);
  });

  it('turns an Unsplash rate-limit response into a 429 that is not cached', async () => {
    fetch.mockResolvedValue(new Response('Rate Limit Exceeded', { status: 403 }));
    const res = await call('?query=bear');
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatch(/limit/i);
    expect(res.headers.get('Netlify-CDN-Cache-Control')).toBeNull();
  });

  it('returns 502 when Unsplash fails or is unreachable', async () => {
    fetch.mockResolvedValueOnce(new Response('oops', { status: 500 }));
    expect((await call('?query=bear')).status).toBe(502);
    fetch.mockRejectedValueOnce(new Error('network down'));
    expect((await call('?query=bear')).status).toBe(502);
  });

  it('falls back to page 1 when the requested page has no photos', async () => {
    fetch
      .mockReturnValueOnce(upstreamOk([]))
      .mockReturnValueOnce(upstreamOk([{ alt_description: 'a xerus', urls: { small: 'https://img/x.jpg' } }]));
    const res = await call('?query=xerus&page=3');
    expect((await res.json()).results).toHaveLength(1);
    const pages = fetch.mock.calls.map(([u]) => new URL(u).searchParams.get('page'));
    expect(pages).toEqual(['3', '1']);
  });

  it('does not retry when page 1 is already empty, and does not cache the empty answer', async () => {
    fetch.mockImplementation(() => upstreamOk([]));
    const res = await call('?query=zzzz&page=1');
    expect(await res.json()).toEqual({ results: [] });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(res.headers.get('Netlify-CDN-Cache-Control')).toBeNull();
  });

  it('stops at the first rate-limit response during the fallback', async () => {
    fetch.mockReturnValueOnce(upstreamOk([])).mockResolvedValueOnce(new Response('', { status: 403 }));
    expect((await call('?query=xerus&page=2')).status).toBe(429);
  });

  it('credits the photographer with a tagged link back to Unsplash', async () => {
    fetch.mockImplementation(() =>
      upstreamOk([
        {
          alt_description: 'a bear',
          urls: { small: 'https://img/small.jpg' },
          user: { name: ' Jane Doe ', links: { html: 'https://unsplash.com/@janedoe' } },
        },
      ])
    );
    const { results } = await (await call('?query=bear')).json();
    expect(results[0].credit).toEqual({
      name: 'Jane Doe',
      url: 'https://unsplash.com/@janedoe?utm_source=alphabet_words&utm_medium=referral',
    });
  });

  it.each([
    ['a non-Unsplash link', { name: 'Eve', links: { html: 'https://evil.example/@eve' } }],
    ['a non-https link', { name: 'Eve', links: { html: 'http://unsplash.com/@eve' } }],
    ['a look-alike host', { name: 'Eve', links: { html: 'https://unsplash.com.evil.example/@eve' } }],
    ['a missing name', { name: '', links: { html: 'https://unsplash.com/@eve' } }],
    ['no user at all', undefined],
  ])('leaves out the credit for %s', async (_label, user) => {
    fetch.mockImplementation(() =>
      upstreamOk([{ alt_description: 'x', urls: { small: 'https://img/s.jpg' }, user }])
    );
    const { results } = await (await call('?query=bear')).json();
    expect(results[0].credit).toBeNull();
  });
});
