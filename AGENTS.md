# Agent notes for Overpour

## Testing

Tests live in `tests/` and run with `npm test` (Node's built-in `node:test`). Keep the suite small and meaningful:

- Test behaviour through public interfaces (user actions, rendered output, stored data), not internals or mocks.
- One test per behaviour or branch; no duplicates.
- Prefer table-driven cases over copy-pasted tests.
- Don't test trivial code or framework/browser behaviour.
- A regression test names the bug it guards (ticket ID or a short description) in its title.
- A new test must fail without the change it covers; check this before committing.
- When adding several tests at once, review the suite size and cut anything that's now redundant.

## UI changes and verification

- Screens have no URLs, so `scripts/drive.mjs` is how a change is seen working: `npm run e2e` builds, serves `vite preview`, runs every flow in Chromium and saves screenshots to `artifacts/` (gitignored) at 390x844 and 1280x800.
- A ticket that changes what the user sees attaches the relevant driver screenshots as its UI evidence (the Proof `ui:` line). Run a single flow with `npm run drive -- <flow>`.
- Check a live release with `BASE_URL=https://overpour.keglab.dev npm run drive`.
- `docs/feature-map.md` names every screen and control. Add new controls there and exercise them in the driver; `npm test` fails if a name in the map is not used by the driver.
- One-time setup on a new machine: `npx playwright install chromium`.
