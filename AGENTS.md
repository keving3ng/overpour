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
