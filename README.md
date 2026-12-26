# Flip 7 Scoreboard

A scoreboard for family games of Flip 7, at [flip7.tommcclean.me](https://flip7.tommcclean.me).

Unofficial, and not connected to the makers of Flip 7.

## How it works

- **Page:** plain HTML, CSS and JavaScript in `public/`, with no build step and no server code.
- **Scores:** saved in the browser's localStorage, so each browser has its own board and nothing leaves the device.
- **Moving devices:** Backup downloads the players, scores and past games to a file, and restores them from one.
- **Offline:** it installs as an app and opens without a connection, through `public/sw.js`. A new file in `public/` must be added to its list; a test checks this.
- **Hosting:** a Cloudflare Worker that only serves static files.

## Run it locally

Needs Node 22 or later.

```bash
npm install
npm run dev      # serve the site
npm run check    # tests
```

## Deploy

`wrangler.jsonc` sets the custom domain. The first deploy creates the DNS record and certificate, as long as `tommcclean.me` is a zone in the same Cloudflare account.

**From GitHub.** Every push to `main` runs the tests and then deploys (`.github/workflows/deploy.yml`). It needs two repository secrets:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`: made from Cloudflare's "Edit Cloudflare Workers" template, limited to this account and the `tommcclean.me` zone

**From a computer:** `npx wrangler login`, then `npm run deploy`.
