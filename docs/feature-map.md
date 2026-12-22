# Overpour feature map

The shared vocabulary for screens and controls. Names in backticks are accessible names (or visible labels) exactly as the browser exposes them.
`scripts/drive.mjs` uses every one of them, and `tests/feature-map.test.js` fails if a name here is missing from the driver.
Run the driver with `npm run e2e`; it saves screenshots to `artifacts/<flow>-<viewport>.png` (390x844 phone and 1280x800 desktop).

## Home (flow: `home`)

- Heading `Choose a recipe.`
- Featured card button `Open Tetsu Kasuya 4:6 recipe`
- `All recipes` button
- Bottom navigation `Main navigation` with buttons `Home` and `Library`
- Header label `Offline ready` only once a service worker is active (flow: `offline-shell`); `Not yet available offline` when registration or install fails or service workers are unavailable, and nothing while it is still installing

## Library (flows: `library-filter`)

- Heading `Library`
- Each recipe row shows its brewer, `30g : 500g` coffee and water, and ratio
- Select `PORTION SIZE` (options `Any amount`, then one per distinct water amount, such as `500 ml`)
- Select `COFFEE WEIGHT` (options `Any amount`, then one per distinct dose, such as `30 g`)
- Both selects are remembered on the device and restored when the Library opens; `Any amount` clears them
- Empty state `No recipes match these filters.`
- Button `Create a recipe`

## Set-aside recipes (flow: `set-aside-recipes`)

- A saved recipe that no longer passes validation is moved out of the recipe list into its own storage key instead of being deleted on the next save (POUR-62); it is never repaired automatically
- The Library then shows one line that starts `1 saved recipe could not be read and was set aside.` (with the count)
- `Export recipes` writes them into the backup file's `setAside` list and the notice says `Exported 1 recipe (plus 1 set aside)`; importing that file sets them aside again on the new device

## Your data (flow: `backup-export-import`)

- On the Library, under the recipes: status text that starts `This browser has agreed to keep your recipes.` when persistent storage is granted, otherwise it says the browser may clear them
- Button `Export recipes` downloads one versioned JSON file of your own recipes and settings, then the notice `Exported 1 recipe and your settings`
- Button `Import recipes` opens a file picker; a good file adds its recipes (replacing ones with the same id) and restores the settings with the notice `Imported 1 recipe and your settings.`; a bad file changes nothing and shows `This file cannot be imported: it is not an Overpour backup.` (or the reason)
- After saving your first recipe of your own, its recipe screen shows the hint `Keep your recipes` (mentions `Add to Home Screen`) once, with button `Dismiss`; it never shows when Overpour runs from the Home Screen

## Detail (flow: `detail`)

- Heading with the recipe name, for example `James Hoffmann V60`
- Region `Recipe measurements`
- Button `Edit recipe` on your own recipes; built-in recipes have no edit or copy button
- Button `Brew this recipe`
- Button `☆ Set as default`, which becomes `★ Default recipe`
- Button `Back`
- Switch `Sound cues` (flow: `sound-cues`), off by default and remembered on the device; when on, a beep at each new pour step and a double beep when the brew completes
- Switch `Count my brews` (flow: `pour-counter`), on by default and remembered on the device, with a one-line disclosure; when on, a finished brew adds one to an anonymous count by method and the screen shows today's count for the recipe's method, for example `128 V60s brewed today`; when off, the app sends nothing
- Source credit link `@dailycafeclub` on recipes published by someone else (Chad Wong V60); recipes without a source show none

## Recipe links (flow: `share-link`)

- Each built-in recipe opens at /r/ followed by its id, for example /r/v60-30-500 for `James Hoffmann V60`, in a fresh browser and offline; the address stays there while the recipe (or its brew) shows, so a reload reopens it
- The page at that address carries that recipe's title in its Open Graph tags, so a pasted link previews with the recipe name
- Button `Share recipe` on built-in recipes only: opens the system share sheet, or copies the link and shows `Link copied` where there is no share sheet
- An unknown id opens the Library with the notice `That recipe link is not in Overpour`

## Navigation (flow: `back-navigation`)

- Every screen change adds one browser history entry, so browser Back and Android back return one screen at a time and Forward goes again (POUR-57)
- The recipe and brew screens have the recipe's address (/r/ and its id); every other screen is /; a reload reopens the recipe
- Back during a brew does what `Return to recipe` does: the brew pauses and the recipe shows; Forward shows the paused brew. The brew itself is never in the address or storage (POUR-17)
- Leaving the editor (save, cancel or delete) replaces its entry, so Back after saving goes to where the editor was opened from
- Back from the first screen leaves the app, as on any site
- A new screen opens at the top; Back returns to the same place in the list (POUR-81)
- Each screen has its own browser title, and opening one moves focus to its heading (POUR-83)

## Editor (flow: `editor-create-validate-save-delete`)

- Headings `New recipe` and `Edit recipe`
- Fields `Name`, `Coffee (g)`, `Water (g)`, `Total time`, `Brewer` (total time stays its own field: it runs past the last step's start, to the end of the drawdown)
- Row `Notes` (closed unless the recipe has notes) holding `Flavor notes` and `Prep notes`
- Each step is one line (number, name, start time, water) that opens to edit; one step is open at a time, and a new step opens by itself with focus on its name
- Per step: `Step name`, `Starts at`, `Pour to (g)`, `What to do`, and button `Remove step 3` (the number is the step)
- Saving with an error opens the closed step or Notes that holds the field, marks it, shows the error beside it (linked with aria-describedby) and moves focus to it
- Button `Add a step`
- Button `Save recipe` (new) or `Save changes` (existing)
- Button `Delete this recipe` (your own recipes only)
- Field errors name the step and field, for example `Name: add a name for the recipe.`, `Step 2, What to do: say how to pour in this step.` and `Step 2, Starts at: start after step 1 at 1:30.`; typing in the field clears its error
- Notices `Recipe saved on this device.` and `Driver V60 deleted.` (the name is the recipe)
- Leaving with unsaved changes by `Cancel`, browser Back or a reload asks first, and staying keeps what was typed; an untouched editor closes without asking (POUR-82)

## Two tabs (flow: `two-tabs`)

- A recipe saved in one tab (for example Safari and the Home Screen app) shows in the other tab's `Library` without a reload
- Saving in one tab keeps the other tab's recipes, and a recipe deleted in one tab is not brought back by a save in the other

## Brew (flow: `brew-start-pause-reset`)

- Button `Start brew timer` (the Start overlay on the ring; only before the brew starts)
- Status text `Tap Start to begin`, `GET READY`, `Timer running`, `Timer paused`
- Button `Pause timer` while running, `Resume timer` while paused; hidden before the start, during the countdown and once the brew is complete (POUR-74)
- Button `Restart brew`
- Button `Return to recipe`
- There is no Back, Skip, Previous or Next control on this screen (POUR-3)
- Keyboard focus stays on the pause control through pause, resume and step changes; starting with Start moves focus to the timer ring during the countdown and then to `Pause timer` (POUR-76); one hidden live region outside the screen announces each step and status change once (POUR-58)

- Leaving during the 3-2-1 countdown with `Return to recipe` never starts the timer afterwards (flow: `brew-exit-during-countdown`)
- On a phone held sideways the timer sits beside the step and everything fits without scrolling (flow: `brew-sideways`)

## Finish (flow: `brew-finish`)

- Status text `Brew complete`
- Elapsed time `3:30` for the default recipe
- No pause or resume control (POUR-74)
- Button `Finish` (opens the summary)
- Summary screen with an illustration, a short closing line and the recipe's name and time
- Button `Brew again` (summary), `Back to recipes` (summary)
- Button `Return to recipe`
