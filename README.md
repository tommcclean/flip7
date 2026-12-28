# Flip 7 Scoreboard

A scoreboard for family games of Flip 7, at [flip7.tommcclean.me](https://flip7.tommcclean.me).

Unofficial, and not connected to the makers of Flip 7.

## How it works

- **Page:** plain HTML, CSS and JavaScript in `public/`, with no build step and no server code.
- **Scores:** saved in the browser's localStorage, so each browser has its own board and nothing leaves the device.
- **Welcome:** first-time visitors get three cards showing how it works, and can add their players on the last. It can be replayed from Settings.
- **Settings:** points to win, the Flip 7 bonus, and which cards are in the deck. They are saved with the board.
- **Moving devices:** Backup, under Settings, downloads the players, scores and past games to a file, and restores them from one.
- **Offline:** it installs as an app and opens without a connection, through `public/sw.js`. A new file in `public/` must be added to its list; a test checks this.
- **Hosting:** Cloudflare Pages. The DNS for `tommcclean.me` is at Namecheap, and Workers can only use a custom domain whose DNS is on Cloudflare.

## Run it locally

Needs Node 22 or later.

```bash
npm install
npm run dev      # serve the site
npm run check    # tests
```

## Deploy

Every push to `main` runs the tests, deploys, and attaches `flip7.tommcclean.me` to the Pages project if it isn't already (`.github/workflows/deploy.yml`).

It needs two repository secrets:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`, with the Account, Cloudflare Pages, Edit permission

And one DNS record at Namecheap, added after the first deploy:

| Type | Host | Value |
|---|---|---|
| CNAME | `flip7` | `flip7-tommcclean.pages.dev` |

The first deploy's summary shows the exact value.

## Licence

The code is under the [MIT licence](LICENSE). The fonts in `public/fonts` are under the SIL Open Font License, included beside them. The licence does not cover the Flip 7 name, which belongs to its owners.
