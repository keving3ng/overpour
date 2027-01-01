# Overpour feature map

The shared vocabulary for screens and controls. Names in backticks are accessible names (or visible labels) exactly as the browser exposes them.
`scripts/drive.mjs` uses every one of them, and `tests/feature-map.test.js` fails if a name here is missing from the driver.
Run the driver with `npm run e2e`; it saves screenshots to `artifacts/<flow>-<viewport>.png` (390x844 phone and 1280x800 desktop).

## Colors

Orange means pour, green means no water (stir, swirl, wait), cream is for reading and dark brown is the finish.

## Home (flows: `home`, `usual-brew`, `recipe-filter`, `offline-line`)

One screen holds everything: the wordmark, the usual recipe and every recipe. There is no Library screen and no bottom bar (POUR-132).

- Heading `Overpour` (the wordmark)
- `Your usual` with the default recipe: button `Open Tetsu Kasuya 4:6 recipe` opens it, button `Brew` goes straight to its brew screen
- While a brew is paused, `Paused brew` takes that place, and the button is `Return to brew` with the elapsed time
- Group `Coffee dose` with buttons `All`, `20 g`, `30 g` and one per distinct dose; the choice is remembered on the device, also when it was saved by the old Library, and `All` clears it
- Each recipe row shows its brewer, coffee and water such as `Hario V60 · 30 g to 500 g` and its total time
- Switch `Count my brews` (flow: `pour-counter`), on by default and remembered on the device, with a one-line disclosure; when on, a finished brew adds one to an anonymous count by method and the screen shows today's count for the usual recipe's method, for example `128 V60s brewed today`, or no line when none were brewed (POUR-130); when off, the app sends nothing; it follows a change made in another tab (POUR-99)
- Line `Offline ready` only once a service worker is active (flow: `offline-shell`), appearing in place; `Not yet available offline` when registration or install fails or service workers are unavailable, and nothing while it is still installing (POUR-104); a release is saved for offline use only once all its files are, the font included, and a stalled network shows the saved app after 3 seconds (POUR-88), and a server error shows it at once (POUR-89); a new release opens only once its files are saved too, so a weak connection shows the saved app and never an empty screen (POUR-98); the app opens offline right after the first visit, whatever Vary header its files came with (POUR-90)

## Recipe (flow: `detail`)

- Heading with the recipe name, for example `James Hoffmann V60`
- Level 2 headings `Prep`, `Steps` and `About` title the recipe's sections, so a screen reader can jump between them (POUR-106)
- Region `Recipe measurements`
- Steps show the total to pour to, and when to finish the pour where the source says so; a step without water shows no total
- Button `Brew`, or `Return to brew` with the elapsed time while a brew of this recipe is paused; it opens the paused brew (POUR-95)
- Button `Set as default` (a star), which becomes `Default recipe` and says `is now your usual`; it follows a default picked in another tab without redrawing the screen (POUR-105)
- Button `Back`, which returns to the same place in the list
- When a choice cannot be saved, a notice says so on that screen until a save works, and the switch keeps its real setting; a notice never follows to the next screen (flow: `settings-not-saved`, POUR-89)
- Source credit link, such as `@dailycafeclub` or `Hario UK`, on every recipe (POUR-86)

## Recipe links (flow: `share-link`)

- Each recipe opens at /r/ followed by its id, for example /r/v60-30-500 for `James Hoffmann V60`, in a fresh browser and offline; the address stays there while the recipe (or its brew) shows, so a reload reopens it
- The page at that address carries that recipe's title in its Open Graph tags, so a pasted link previews with the recipe name
- Button `Share recipe`: opens the system share sheet, or copies the link and shows `Link copied` where there is no share sheet
- An unknown id opens Home with the notice `That recipe link is not in Overpour`; like every notice it has a `Dismiss notice` button, so on a phone held sideways it never has to sit over the recipes (POUR-117)

## Navigation (flow: `back-navigation`)

- Every screen change adds one browser history entry, so browser Back and Android back return one screen at a time and Forward goes again (POUR-57)
- The recipe and brew screens have the recipe's address (/r/ and its id); every other screen is /; a reload reopens the recipe, and Back from a reloaded recipe still works
- Back during a brew does what `Leave brew` does: the brew pauses and the screen it was opened from shows; Forward shows the paused brew. The brew itself is never in the address or storage (POUR-17)
- Back from the first screen leaves the app, as on any site
- A new screen opens at the top; Back returns to the same place in the list (POUR-81), also after Back, Forward, Back (POUR-97), and so does the `Back` button on the recipe (POUR-132); Forward returns to the place a screen was left with Back (POUR-121)
- The second tap of a double tap never presses a button on the screen the first tap opened (POUR-88), and holding Enter presses a button once (POUR-89)
- Each screen has its own browser title, and opening one moves focus to its heading (POUR-83), also when history jumps from one recipe straight to another (POUR-90)

## Brew (flow: `brew-start-pause-reset`)

The drawing is the brew: the kettle pours while water should be going in, the dripper fills and drains, and the cup fills to the total (POUR-132).

- Button `Start brew timer`, only before the brew starts
- `Get ready: ` with 3, 2, 1 during the countdown, when there is no button to press by accident (POUR-74)
- Button `Pause timer` while running, `Resume timer` while paused
- Button `Restart brew`, only while paused
- Button `Leave brew`
- Switch `Sound cues` (flow: `sound-cues`), off by default and remembered on the device, following a change made in another tab (POUR-99); when on, a beep at each new step and a double beep when the brew completes
- There is no Back, Skip, Previous or Next control on this screen (POUR-3)
- The large goal is the total the scale should read, with the water to add beside the step name, such as `Pour 2 · add 70 g`; a step without water says so and shows its name large instead, on green
- A line such as Step 2 of 4 shows where the brew is, and a step says when to finish its pour where the source gives a time
- The next step is always on screen, with the time left and one bar above it that fills until that step starts; there is no chart of the whole brew. From 10 seconds before it, or for the last third of a step shorter than 30 seconds (POUR-89, POUR-125), that line lights up as `Get ready: 120 g`; the large goal stays the current step's until that step ends, and does not move (POUR-127). The last step counts down to `Done`
- The brew screen opens with focus on Start; keyboard focus stays on the pause control through pause, resume and step changes; starting with Start moves focus to the time during the countdown and then to `Pause timer` (POUR-76); one hidden live region outside the screen announces each status change once (POUR-58), each preview with how many seconds are left, and each step with its total when it starts (POUR-96), and is empty on every other screen
- A button held down while the countdown or step changes still works when it is released (flow: `brew-press-during-change`, POUR-90)
- Time spent redrawing the screen still counts as brew time (flow: `brew-slow-screen`)
- Changing the device clock while the brew is on screen leaves the brew time, pause and resume unchanged (flow: `brew-clock-jump`, POUR-92); setting it forward while the page is hidden counts as sleep, because a page cannot tell the two apart; sleep before the brew starts is never counted (flow: `brew-lock-in-countdown`, POUR-99)
- Leaving during the 3-2-1 countdown never starts the timer afterwards (flow: `brew-exit-during-countdown`)
- Every step of every recipe fits without scrolling on a 320x568 phone, and on a phone held sideways, down to 320px high, where the drawing sits beside the step (flows: `brew-every-step`, `brew-sideways`)
- Pausing or leaving at the moment a step starts or the brew ends still gives that cue and counts the brew (flow: `brew-cue-on-pause`)

## Finish (flow: `brew-finish`)

- The end of the brew opens this screen by itself: one of three pictures, a short closing line, and the recipe's name and time
- Button `Done` (goes back to Home)
- Button `Brew again`
- Button `Back` shows the screen the brew was opened from, and Forward shows the finish again (POUR-91)
- On small phones and phones held sideways the closing line and both buttons show without scrolling, and every picture fills its side (flow: `brew-sideways`, POUR-91)
