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

`npm run build` produces static files in `dist/`. The included `Dockerfile` and `nginx.conf` serve them from a container on port 8080.
