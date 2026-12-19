# Animal Alphabet and Words

A small React app for learning the alphabet. Each letter has an animal word; click a
letter to see it, or click the word to load a photo of that animal from Unsplash.

Live site: https://alphabet-words.netlify.app/

A capstone project for the PurpleBeard Front-End Web Development Bootcamp
(completed December 2022, Shaira Silos).

## Features

- Click a letter or a word to **hear it read aloud** (browser speech; the 🔊 buttons
  replay it, and "Sound on/off" mutes everything and is remembered).
- Click a word to see a **photo of that animal** from Unsplash, credited to the
  photographer with a link back to Unsplash (as Unsplash's API guidelines ask).
- Photos are cached in the browser, and by Netlify's CDN, so repeat clicks don't use
  up the Unsplash request limit.

## Tech stack

- [React 18](https://react.dev/) with function components and hooks
- [Vite](https://vite.dev/) for the dev server and production build
- [React Router 6](https://reactrouter.com/) for the Home and About pages
- [Material UI](https://mui.com/) for the About card
- A [Netlify Function](https://docs.netlify.com/build/functions/overview/) that calls the
  [Unsplash API](https://unsplash.com/developers), so the key stays on the server
- Web Speech API (`speechSynthesis`) for reading aloud
- [Vitest](https://vitest.dev/) and React Testing Library for tests
- Docker (optional) for running the app without installing Node

## Getting an Unsplash key

The app needs an Unsplash **Access Key** (not the Secret Key).

1. Create an app at https://unsplash.com/oauth/applications.
2. Copy its **Access Key**.
3. Copy `.env.example` to `.env` and paste the key in:

   ```
   UNSPLASH_ACCESS_KEY=your_access_key
   ```

`.env` is gitignored. Never commit a real key. The key is only read by the server-side
function (`netlify/functions/unsplash.js`); it is **not** included in the JavaScript
sent to browsers.

> Free Unsplash apps are limited to 50 requests per hour. On Netlify, successful
> answers are cached at the CDN for a day, so most clicks never reach Unsplash. If the
> limit is hit anyway, the page says so; try again in an hour.

## Run it

### With Docker

```sh
docker compose up
```

Open http://localhost:3000. Code changes reload automatically (changes to
`netlify/functions/` need a restart: `docker compose restart dev`).

To try the production build:

```sh
docker compose --profile prod up --build prod
```

Open http://localhost:8080.

### Without Docker

Requires Node 20.19 or newer (`.nvmrc` pins 22).

```sh
npm install
npm run dev        # http://localhost:3000
```

The dev server and `npm run preview` both serve the function at `/api/unsplash`, so
the app behaves the same locally as on Netlify.

| Command              | What it does                                  |
| -------------------- | --------------------------------------------- |
| `npm run dev`        | Start the dev server with hot reload          |
| `npm run build`      | Create the production build in `build/`       |
| `npm run preview`    | Serve the production build locally            |
| `npm test`           | Run all tests once                            |
| `npm run test:watch` | Re-run tests as you edit                      |

## Tests

```sh
npm test                           # with Node installed
docker compose run --rm test       # with Docker
```

They cover the function (input checks, rate-limit handling, key kept out of URLs,
photographer credit), the speech helper, the Home page (photos, credits, error messages,
caching, sound on/off) and the About page. Tests never call Unsplash; it is mocked.

A GitHub Action (`.github/workflows/alphabet-cards-ci.yml`, at the repository root)
runs `npm ci`, `npm test` and `npm run build` on every push to `master` and on every
pull request that touches `alphabet-cards/`. Check the **Actions** tab on GitHub for the
result.

## Deploying to Netlify

The app lives in the `alphabet-cards/` folder of a larger repository, so tell
Netlify where to look (Site configuration → Build & deploy → Continuous deployment):

| Setting             | Value                     |
| ------------------- | ------------------------- |
| Base directory      | `alphabet-cards`          |
| Build command       | `npm run build`           |
| Publish directory   | `alphabet-cards/build`    |

Functions are picked up from `alphabet-cards/netlify/functions` automatically
(`netlify.toml`). Then add this environment variable under
Site configuration → Environment variables:

| Name                  | Value                    |
| --------------------- | ------------------------ |
| `UNSPLASH_ACCESS_KEY` | your Unsplash Access Key |

Redeploy after changing it (Deploys → Trigger deploy → Deploy site).

`public/_redirects` routes `/api/unsplash` to the function and sends every other path
to `index.html`, so refreshing https://alphabet-words.netlify.app/about works.

## Project structure

```
alphabet-cards/
├── index.html                  Vite entry page
├── vite.config.js              Vite + Vitest settings, serves the function locally
├── netlify.toml                Tells Netlify where the functions are
├── netlify/functions/
│   └── unsplash.js             Server-side Unsplash search (holds the key)
├── tests/
│   └── unsplash.test.js        Tests for the function (kept out of netlify/functions)
├── Dockerfile                  Production preview image
├── compose.yaml                dev (default), prod and test services
├── public/
│   ├── _redirects              Netlify routing rules
│   ├── about-animals.svg       Image on the About page
│   └── styles.css
└── src/
    ├── index.jsx               App entry
    ├── utils.js                Small helpers
    ├── speech.js               Read-aloud helper (+ speech.test.js)
    ├── lettersList.js          Letters and their animal words
    ├── BasicRouting/           Router and nav
    ├── Pages/                  Home, About, ErrorPage (each with tests where present)
    └── components/             App, RenderLetters, Word
```

## Troubleshooting

- **"Image service is not configured"**: `UNSPLASH_ACCESS_KEY` isn't set. Add it to
  `.env` (local) or Netlify's environment variables, then restart or redeploy.
- **"Photo limit reached"**: the key hit Unsplash's 50 requests/hour limit.
- **"The image service had a problem"**: Unsplash rejected the request. A wrong or
  revoked key causes this; use the Access Key, not the Secret Key.
- **No sound**: your browser may not support speech synthesis (the sound buttons are
  hidden then), the tab may be muted, or the device may have no English voice installed.
- **Docker build fails with an `xattr` error on an external drive**: macOS leaves
  `._*` files behind. Run `find . -name '._*' -delete` and try again.
