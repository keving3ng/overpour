# Overpour product plan

## Product intent

Overpour should make a good pour-over easy to repeat. It is designed first for a phone beside the kettle: choose a recipe, see the next pour and target weight, and keep the brew moving without mental arithmetic.

Overpour is a phone-first companion for choosing a pour-over recipe, following each pour target, and focusing on the brew. V1 is personal and offline-first.

## First milestone

The product direction is confirmed as a personal, offline brewing companion. V1 delivers a dependable local-first app:

1. Make the brew flow clear and reliable, including timer controls, step progress, and recovery when the app is interrupted.
2. Make the recipe library real, with built-in recipes and the ability to create, edit, and delete personal recipes.
3. Store recipes on the device so they survive refreshes and work offline.
4. Keep core screens usable on small phones; make controls accessible and understandable.

Brew history is intentionally out of scope for the first milestone. The History tab should be hidden or presented as unavailable until that scope is revisited. No account, community, or sync service is planned for this milestone.

## V1 implementation

- Home and Library screens show three built-in recipes and local custom recipes. A user can choose a go-to recipe.
- Recipe details include coffee dose, water amount, ratio, total time, timed step targets, and instructions.
- Users can create, edit, duplicate built-ins, and delete custom recipes. Inputs are validated before saving.
- The guided brew timer can be paused, resumed, reset, and moved through manually without resetting elapsed time during the current page session. Leaving or reopening the app starts a fresh brew session.
- The installable PWA caches its production app shell and bundles, uses local storage for recipes, and has no external font dependency.
- Brew history, accounts, sharing, cloud sync, and settings are not part of v1.

## Later decisions

- Could recipe sharing become useful after v1?
- Should brew history be added later, and if so should it include ratings, tasting notes, and adjustments?
- Should the app support multiple brewers, scales, or guided timer automation beyond the current manual steps?
- Is cross-device sync needed, or is local-only storage the desired end state?

## Candidate follow-on work

- Recipe import/export.
- Brew ratings, tasting notes, and comparisons across attempts.
- More brew methods and recipe guidance.
- Optional backup or sync, if multiple-device use becomes important.

These are possibilities, not committed scope. Resolve the open product decisions before expanding into accounts, community features, or analytics.

## Product principles

- Keep attention on the brew: show the current action, target weight, and time prominently.
- Make the common path usable with one hand and without an account.
- Preserve a user's recipes across refreshes and offline use.
- Keep defaults useful; customization should improve a brew, not slow one down.
