# Overpour

Overpour is a pour-over coffee timer web app. One screen lists every recipe with your usual one tap from brewing. During a brew the screen shows the total to pour to, the next step, and a dripper that fills and drains with the water: orange means pour, green means no water. It also has share links, optional sound cues, and an anonymous brew counter. It is built with Vite and plain JavaScript, with no framework.

<p>
  <img src="docs/screenshots/brew-timer.png" alt="A brew at the third pour: pour to 180 g, next 240 g" width="240">
  <img src="docs/screenshots/home.png" alt="The start screen with the usual recipe and the recipe list" width="240">
  <img src="docs/screenshots/recipe.png" alt="A recipe with its steps and the total to pour to at each one" width="240">
</p>

## Run locally

```sh
npm install
npm run dev
```

Other commands: `npm test`, `npm run lint`, `npm run build`, and `npm run e2e` (drives the built app in Chromium and saves screenshots to `artifacts/`; run `npx playwright install chromium` once first).

Released under the [MIT License](LICENSE). The bundled font, Gabarito, is under the [SIL Open Font License](public/gabarito-license.txt).

See [the product plan](docs/product-plan.md) for the inferred product direction, current implementation, and proposed next steps.

Settings, such as your default recipe, are stored only in this browser on this device. Brew progress starts fresh each time the app is opened; there are no accounts or brew history.

## Features

- **Share links.** Each recipe has its own address, `https://overpour.cafe/r/<recipe id>`, with a link preview. The share button on the recipe screen opens the phone's share sheet, or copies the link where there is none.
- **Sound cues.** Off by default; switch them on with the speaker button on the brew screen. The timer beeps once at each new step and twice when the brew is done, for phones that cannot vibrate. Phones that can vibrate also buzz at the same moments.

## Brew counter and privacy

When a brew finishes, Overpour sends one anonymous count to `/api/pours`: the brew method (V60, Kalita Wave, Origami, Chemex or other pour-over) and the recipe id. Nothing else from the recipe is sent, and the request carries no cookies, account or device id. The server keeps only a total per UTC day, method and recipe; your IP address is used only to rate-limit requests, and Overpour does not store or log it. The start screen shows how many brews of your usual recipe's method were made today.

Counting is on by default. Turn off Count my brews at the bottom of the start screen to stop sending counts and stop fetching the daily total; the choice is saved on this device.

## Hosting and releases

Overpour is hosted on Cloudflare Workers Static Assets, and Cloudflare CI is the release route. `wrangler.jsonc` serves the `dist/` build, and `public/_headers` sets the cache rules: the app shell, `sw.js` and `version.json` are never cached, and browsers check the hashed files under `/assets/` again on each load until the service worker has saved them, because a file missing during a release is answered with the HTML page. Every push to `main` runs the `deploy` job in `.github/workflows/ci.yml` after the checks pass: it builds, stamps `dist/version.json` with the commit, runs `wrangler deploy` with the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets, then runs the smoke check against the live `*.workers.dev` URL and the public domain, https://overpour.cafe. A red deploy job means the release is not live.

The old address, https://overpour.keglab.dev, now only redirects (301) every path to the same path on https://overpour.cafe. It still runs on the legacy Keg host (`Dockerfile`, `nginx.conf`, `keg.json`, `npm run homelab:deploy`) until Keg drops the service; then those files and the `homelab:*` scripts go (POUR-48).
