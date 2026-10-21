# Overpour

Overpour is a mobile-first, installable companion for making pour-over coffee. The current prototype lets you choose a recipe, review its recipe card, follow timed pour steps, and finish a brew.

## Run locally

```sh
npm install
npm run dev
```

See [the product plan](docs/product-plan.md) for the inferred product direction, current implementation, and proposed next steps.

Custom recipes are stored only in this browser on this device. Brew progress starts fresh each time the app is opened; there are no accounts, cloud backups, or brew history in v1.

Overpour is deployed on the home network at [https://overpour.keglab.dev](https://overpour.keglab.dev), with direct LAN fallback at [http://192.168.0.126:8081](http://192.168.0.126:8081). See [homelab deployment notes](docs/homelab-deployment.md) for deployment and update details.
