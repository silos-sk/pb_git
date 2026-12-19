# Animal Alphabet and Words

A small React app for learning the alphabet. Each letter has an animal word; click a
letter to see it, or click the word to load a photo of that animal from Unsplash.

Live site: https://alphabet-words.netlify.app/

A capstone project for the PurpleBeard Front-End Web Development Bootcamp
(completed December 2022, Shaira Silos).

## Tech stack

- [React 18](https://react.dev/) with function components and hooks (`useState`, `useEffect`)
- [Vite](https://vite.dev/) for the dev server and production build
- [React Router 6](https://reactrouter.com/) for the Home and About pages
- [Material UI](https://mui.com/) for the About card
- [Unsplash API](https://unsplash.com/developers) for the animal photos
- [Faker](https://fakerjs.dev/) for the About page image
- Docker (optional) for running the app without installing Node

## Getting an Unsplash key

The app needs an Unsplash **Access Key** (not the Secret Key).

1. Create an app at https://unsplash.com/oauth/applications.
2. Copy its **Access Key**.
3. Copy `.env.example` to `.env` and paste the key in:

   ```
   REACT_APP_UNSPLASH_KEY=your_access_key
   ```

`.env` is gitignored. Never commit a real key.

> Free Unsplash apps are limited to **50 requests per hour**. The app caches each
> word's photo in the browser (`localStorage`), so clicking the same word again
> doesn't use another request. When the limit is hit the page says so; try again
> in an hour.

## Run it

### With Docker

```sh
docker compose up
```

Open http://localhost:3000. Code changes reload automatically. Stop with `Ctrl+C`
(or `docker compose down`).

To try the production build, served by nginx:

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

Other scripts:

| Command           | What it does                                  |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Start the dev server with hot reload          |
| `npm run build`   | Create the production build in `build/`       |
| `npm run preview` | Serve the production build locally            |

## Deploying to Netlify

The app lives in the `alphabet-cards/` folder of a larger repository, so tell
Netlify where to look (Site configuration → Build & deploy → Continuous deployment):

| Setting             | Value                     |
| ------------------- | ------------------------- |
| Base directory      | `alphabet-cards`          |
| Build command       | `npm run build`           |
| Publish directory   | `alphabet-cards/build`    |

Then add the environment variable under Site configuration → Environment variables:

| Name                     | Value                  |
| ------------------------ | ---------------------- |
| `REACT_APP_UNSPLASH_KEY` | your Unsplash Access Key |

The key is read at build time, so **redeploy after changing it**
(Deploys → Trigger deploy → Deploy site).

`public/_redirects` sends every path to `index.html`, so refreshing
https://alphabet-words.netlify.app/about works.

> The key is embedded in the built JavaScript, so anyone can read it from the
> browser. That is normal for Unsplash client keys, but it means you should use a
> key you can rotate, and rotate it if it leaks.

## Project structure

```
alphabet-cards/
├── index.html              Vite entry page
├── vite.config.js          Vite settings (port 3000, output to build/)
├── Dockerfile              Production image: build + nginx
├── compose.yaml            Dev server (default) and prod preview (profile)
├── nginx.conf              nginx config with SPA fallback
├── public/
│   ├── _redirects          Netlify SPA redirect
│   └── styles.css
└── src/
    ├── index.jsx           App entry
    ├── lettersList.js      Letters and their animal words
    ├── BasicRouting/       Router and nav
    ├── Pages/              Home (fetches photos), About, ErrorPage
    └── components/         App, RenderLetters, Word
```

## Troubleshooting

- **"Image service is not configured"**: `REACT_APP_UNSPLASH_KEY` isn't set. Add it to
  `.env` (local) or Netlify's environment variables, then restart or redeploy.
- **"Photo limit reached"**: the key hit Unsplash's 50 requests/hour limit.
- **Images fail with a 401**: the key is wrong or has been revoked. Use the Access Key.
- **Docker build fails with an `xattr` error on an external drive**: macOS leaves
  `._*` files behind. Run `find . -name '._*' -delete` and try again.
