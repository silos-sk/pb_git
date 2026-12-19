// Netlify Function: proxies Unsplash photo search so the Access Key stays on the server.
// Reached at /api/unsplash (see public/_redirects). Local dev serves it via vite.config.js.

const MAX_PAGE = 10;

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

// Unsplash asks apps to credit the photographer and link back with these UTM tags.
const UTM = 'utm_source=alphabet_words&utm_medium=referral';

function unsplashUrl(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.hostname !== 'unsplash.com') return null;
    url.search = UTM;
    return url.toString();
  } catch {
    return null;
  }
}

function creditFor(photo) {
  const name = photo.user && typeof photo.user.name === 'string' ? photo.user.name.trim() : '';
  const url = unsplashUrl(photo.user && photo.user.links && photo.user.links.html);
  return name && url ? { name, url } : null;
}

export default async (req) => {
  if (req.method !== 'GET') return json({ error: 'Method not allowed.' }, 405);

  const url = new URL(req.url);
  const query = (url.searchParams.get('query') || '').trim();
  if (!query || query.length > 40 || !/^[\p{L}\p{N} '-]+$/u.test(query)) {
    return json({ error: 'Invalid search word.' }, 400);
  }

  const requestedPage = Number.parseInt(url.searchParams.get('page') || '1', 10);
  const page = Number.isInteger(requestedPage)
    ? Math.min(Math.max(requestedPage, 1), MAX_PAGE)
    : 1;

  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return json({ error: 'Image service is not configured.' }, 500);

  // Ask for the requested page; rare words (like "xerus") have no results past
  // page 1, so fall back to page 1 when the requested page comes back empty.
  const pagesToTry = page > 1 ? [page, 1] : [1];
  let photo = null;

  for (const pageNumber of pagesToTry) {
    const params = new URLSearchParams({
      query,
      page: String(pageNumber),
      per_page: '1',
      orientation: 'landscape',
    });

    let upstream;
    try {
      upstream = await fetch(`https://api.unsplash.com/search/photos?${params}`, {
        headers: { Authorization: `Client-ID ${key}`, 'Accept-Version': 'v1' },
      });
    } catch {
      return json({ error: 'Could not reach the image service.' }, 502);
    }

    if (upstream.status === 403 || upstream.status === 429) {
      return json({ error: 'Photo limit reached. Please try again in an hour.' }, 429);
    }
    if (!upstream.ok) return json({ error: 'The image service had a problem.' }, 502);

    const data = await upstream.json();
    if (data.results && data.results.length) {
      photo = data.results[0];
      break;
    }
  }

  // Send only what the app uses.
  const results = photo
    ? [
        {
          alt_description: photo.alt_description || null,
          urls: { small: photo.urls && photo.urls.small },
          credit: creditFor(photo),
        },
      ]
    : [];

  // Cache photos at Netlify's CDN so visitors share one Unsplash request.
  // Empty answers are not cached.
  if (!results.length) return json({ results }, 200);
  return json({ results }, 200, {
    'Cache-Control': 'public, max-age=3600',
    'Netlify-CDN-Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
  });
};
