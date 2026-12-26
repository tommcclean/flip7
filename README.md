# Flip 7 Scoreboard

A live scoreboard for family games of Flip 7, at [flip7.tommcclean.me](https://flip7.tommcclean.me). Score on a phone and every other screen showing the board updates at once.

Unofficial, and not connected to the makers of Flip 7.

## How it works

- **Page:** plain HTML, CSS and JavaScript in `public/`, with no build step.
- **Worker:** `src/index.ts` serves `/api/*`. Cloudflare serves everything else straight from `public/`.
- **Boards:** each board is a Durable Object with its own unguessable link, `/b/<code>`. There are no accounts: anyone with the link can see and change that board.
- **Saving:** every save names the version it was made from. The server refuses an out-of-date one, so two phones cannot overwrite each other.
- **Visiting `/`** reopens the last board used in that browser, or starts a new one.

## Run it locally

Needs Node 22.18 or later.

```bash
npm install
npm run dev      # local Worker, boards included
npm run check    # types and tests
```

## Deploy

`wrangler.jsonc` sets the custom domain. The first deploy creates the DNS record and certificate, as long as `tommcclean.me` is a zone in the same Cloudflare account.

**From GitHub (recommended).** In the Cloudflare dashboard, open Workers & Pages, create an application from this repo, and use:

- **Project name:** `flip7` (it must match `name` in `wrangler.jsonc`)
- **Build command:** `npm run check`
- **Deploy command:** `npx wrangler deploy`

Every push to the default branch then deploys.

**From a computer:** `npx wrangler login`, then `npm run deploy`.

## Move a board

Share, then Download Backup saves the players, scores and past games. Restore Backup on another board brings them back.
