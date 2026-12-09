# Overpour

Overpour is a pour-over coffee timer web app. It has a recipe library, a guided brew timer with Start and Pause, and portion scaling that adjusts a recipe's amounts to the size of brew you want. It is built with Vite and plain JavaScript, with no framework.

<!-- screenshot: brew screen -->

## Run locally

```sh
npm install
npm run dev
```

Other commands: `npm test`, `npm run lint`, and `npm run build`.

Released under the [MIT License](LICENSE).

See [the product plan](docs/product-plan.md) for the inferred product direction, current implementation, and proposed next steps.

Custom recipes are stored only in this browser on this device. Brew progress starts fresh each time the app is opened; there are no accounts, cloud backups, or brew history in v1.

Overpour is deployed on a home network. See [homelab deployment notes](docs/homelab-deployment.md) for deployment and update details.
