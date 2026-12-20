# Overpour

Overpour is a pour-over coffee timer web app. It has a recipe library, a guided brew timer with Start and Pause, share links for built-in recipes, backup files for your own recipes, optional sound cues, and an anonymous brew counter. It is built with Vite and plain JavaScript, with no framework.

<p>
  <img src="docs/screenshots/brew-timer.png" alt="Brew timer mid-brew, showing the current pour phase" width="280">
  <img src="docs/screenshots/recipe-library.png" alt="Recipe library listing the built-in recipes" width="280">
</p>

## Run locally

```sh
npm install
npm run dev
```

Other commands: `npm test`, `npm run lint`, `npm run build`, and `npm run e2e` (drives the built app in Chromium and saves screenshots to `artifacts/`; run `npx playwright install chromium` once first).

Released under the [MIT License](LICENSE).

See [the product plan](docs/product-plan.md) for the inferred product direction, current implementation, and proposed next steps.

Custom recipes are stored only in this browser on this device. Brew progress starts fresh each time the app is opened; there are no accounts, cloud backups, or brew history in v1.

## Features

- **Share links.** Each built-in recipe has its own address, `https://overpour.cafe/r/<recipe id>`, with a link preview. Share recipe on the recipe screen opens the phone's share sheet, or copies the link where there is none. Custom recipes have no share link.
- **Backup.** Export recipes in the Library's Your data section saves your custom recipes and settings (default recipe, sound cues, Library filters) to an `overpour-backup-<date>.json` file. Import recipes reads that file on any device: it adds its recipes, replaces ones with the same id and keeps the rest. Your custom recipes never leave the device any other way.
- **Sound cues.** Off by default; switch them on from any recipe screen. The timer beeps once at each new pour and twice when the brew is done, for phones that cannot vibrate. Phones that can vibrate also buzz at the same moments.

## Brew counter and privacy

When a brew finishes, Overpour sends one anonymous count to `/api/pours`: the brew method (V60, Kalita Wave, Origami, Chemex or other pour-over) and the built-in recipe id, or `custom` for your own recipes. Nothing else from the recipe is sent, and the request carries no cookies, account or device id. The server keeps only a total per UTC day, method and recipe; your IP address is used only to rate-limit requests, and Overpour does not store or log it. The recipe screen shows how many brews of its method were made today.

Counting is on by default. Turn off Count my brews on any recipe screen to stop sending counts and stop fetching the daily total; the choice is saved on this device.

## Hosting and releases

Overpour is hosted on Cloudflare Workers Static Assets, and Cloudflare CI is the release route. `wrangler.jsonc` serves the `dist/` build, and `public/_headers` sets the cache rules: the app shell, `sw.js` and `version.json` are never cached, and the hashed files under `/assets/` are cached for good. Every push to `main` runs the `deploy` job in `.github/workflows/ci.yml` after the checks pass: it builds, stamps `dist/version.json` with the commit, runs `wrangler deploy` with the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets, then runs the smoke check against the live `*.workers.dev` URL and the public domain, https://overpour.cafe. A red deploy job means the release is not live.

The old address, https://overpour.keglab.dev, now only redirects (301) every path to the same path on https://overpour.cafe. It still runs on the legacy Keg host (`Dockerfile`, `nginx.conf`, `keg.json`, `npm run homelab:deploy`) until Keg drops the service; then those files and the `homelab:*` scripts go (POUR-48).
