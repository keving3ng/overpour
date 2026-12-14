# Overpour

Overpour is a pour-over coffee timer web app. It has a recipe library, a guided brew timer with Start and Pause, and portion scaling that adjusts a recipe's amounts to the size of brew you want. It is built with Vite and plain JavaScript, with no framework.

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

## Hosting and releases

Overpour is hosted on Cloudflare Workers Static Assets, and Cloudflare CI is the release route. `wrangler.jsonc` serves the `dist/` build, and `public/_headers` sets the cache rules: the app shell, `sw.js` and `version.json` are never cached, and the hashed files under `/assets/` are cached for good. Every push to `main` runs the `deploy` job in `.github/workflows/ci.yml` after the checks pass: it builds, stamps `dist/version.json` with the commit, runs `wrangler deploy` with the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets, then runs the smoke check against the live `*.workers.dev` URL and the public domain, https://overpour.cafe. A red deploy job means the release is not live.

The old address, https://overpour.keglab.dev, now only redirects (301) every path to the same path on https://overpour.cafe. It still runs on the legacy Keg host (`Dockerfile`, `nginx.conf`, `keg.json`, `npm run homelab:deploy`) until Keg drops the service; then those files and the `homelab:*` scripts go (POUR-48).
