# Agent notes for Overpour

## Testing

Tests live in `tests/` and run with `npm test` (Node's built-in `node:test`). Keep the suite small and meaningful:

- Test behaviour through public interfaces (user actions, rendered output, stored data), not internals or mocks.
- One test per behaviour or branch; no duplicates.
- Prefer table-driven cases over copy-pasted tests.
- Don't test trivial code or framework/browser behaviour.
- A regression test names the bug it guards (ticket ID or a short description) in its title.
- A new test must fail without the change it covers; check this before committing.
- Unit tests import the domain modules directly (no DOM, no `node:vm`). What the screens do is covered by `npm run e2e` (see UI changes and verification below); do not rebuild a fake DOM in `tests/`.
- When adding several tests at once, review the suite size and cut anything that's now redundant.

## UI changes and verification

- Screens have no URLs, so `scripts/drive.mjs` is how a change is seen working: `npm run e2e` builds, serves `vite preview`, runs every flow in Chromium and saves screenshots to `artifacts/` (gitignored) at 390x844 and 1280x800.
- A ticket that changes what the user sees attaches the relevant driver screenshots as its UI evidence (the Proof `ui:` line). Run a single flow with `npm run drive -- <flow>`.
- Check a live release with `BASE_URL=https://overpour.keglab.dev npm run drive`.
- `docs/feature-map.md` names every screen and control. Add new controls there and exercise them in the driver; `npm test` fails if a name in the map is not used by the driver.
- One-time setup on a new machine: `npx playwright install chromium`.

## Code layout

- `src/main.js` is bootstrap only: it installs the routes, loads saved recipes and shows the home screen.
- Domain modules are DOM-free and importable in Node: `recipes.js` (data), `recipe-validation.js` (time parsing, formatting, form validation), `recipe-filter.js`, `brew-timer.js` (pure brew state functions and the only timers), plus `app-state.js`, `recipe-store.js`, `brew-session.js`, `storage.js` (the only `localStorage` user).
- Screens live in `src/views/` and reach each other only through `views/routes.js`. Lint fails if a domain module imports from `src/views/` or uses `document`, `window` or a timer.
- All mutable app state is the one `appState` object in `app-state.js`; assign to its fields rather than adding module-level `let` variables.
- Name numbers (durations, limits) as constants; lint rejects magic numbers and lines over 160 characters.

## Post-release smoke check

`npm run homelab:deploy` runs it automatically after `keg deploy` and exits non-zero if it fails (a failed check means the release is not healthy: keep the ticket in progress). Paste the evidence block and the `RESULT` line into the ticket's `record_delivery` evidence. To run it by hand:

After `keg deploy`, run `npm run smoke -- https://overpour.keglab.dev` from a checkout of the released commit and paste its output into the ticket Proof. It builds, then checks `/version.json` against HEAD (`--sha <commit>` overrides), `no-store` and no ETag on `/` and `/sw.js`, the live bundle against the local build, and the library-filter and brew driver flows. It only reads; the flows write to the browser's local storage, never to the server. Exit 1 means do not call the release live.
