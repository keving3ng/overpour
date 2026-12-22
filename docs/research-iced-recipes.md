# Iced and flash-brew pour-over recipes for Overpour

The parts about the editor and the backup file are out of date since 2026-12-22 (POUR-85).

Research for POUR-55, 2026-12-15. This is research only: nothing in the app changes. Each recipe Kevin picks becomes its own ticket, and so does any change to how the app handles ice.

## What I searched and what I left out

- **Searched for:** pour-over recipes brewed hot straight onto ice (Japanese-style iced coffee, "flash brew", "hot over ice"), published by roasters, cafés and coffee shops on their own websites.
- **Where I looked:** the publisher's own page for every recipe. I opened every source linked below on 2026-12-15 and each loaded (HTTP 200). I checked the key numbers (dose, hot water, ice, temperature) against the page text. I didn't use Instagram and nothing needed a sign-in.
- **Already in the app:** no iced recipe. Every built-in recipe is a hot brew, so none of these duplicate it. Counter Culture (recipe 1) already supplies the two Chemex recipes, but its flash brew is a different recipe.
- **Usable, but less complete than the six below** (not written up):
  - **Devoción, flash brew:** https://www.devocion.com/pages/flash-brew-iced-coffee-brew-guide. 40 g coffee, 300 ml hot water at 205°F (96°C), 200 g small ice, grind one notch finer. It only says "pour as you normally would" and finish pouring by 3:30: no bloom and no pour amounts.
  - **Espresso Parts, Kalita Wave:** https://www.espressoparts.com/blogs/news/kalita-wave-iced-coffee-tutorial (27 June 2024). 20 g coffee, 160 g hot water, 160 g ice, a 60 g bloom for 30 s, then the rest in one pour, 1:30–2:00. The temperature is "195–205 degrees" with no unit, and it is the same size and shape as Kiss the Hippo's recipe (4), which is more precise.
  - **Peace Coffee, quick iced coffee:** https://www.peacecoffee.com/blogs/brew-guides/quick-iced-coffee. 30 g coffee, 300 g "boiling" water, 200 g ice, a 75 g bloom for 45 s, then the rest. No total time.
- **Not used:**
  - **Blue Bottle "Hot over ice":** Blue Bottle returns HTTP 403 to automated reads (as in POUR-54), so I couldn't check it.
  - **James Hoffmann:** only third-party pages quote numbers for his Japanese iced coffee, and they disagree. His own video description isn't readable here, so I left it out rather than guess.
  - **LAMILL:** the guide is a PDF on a Shopify CDN, not a page on LAMILL's site, and I couldn't read it to check the numbers.
  - **Recipe blogs and aggregators** (Just One Cookbook, Homegrounds, Coffee or Die, Gear Patrol and others): not the recipe's original source, or they don't give an author.

## How to read the entries

- **Times** are when each step starts, counted from when the timer starts (m:ss). **Water** is the running total of hot water in grams, matching how Overpour's steps store `target`. Ice is never counted in the steps.
- **Ice** is the ice in the server or carafe that the coffee drips onto. Extra ice in the serving glass is mentioned in the prep notes but isn't part of the recipe amount.
- **Ratios:** "brew ratio" is coffee to hot water (what Overpour shows today). "Total ratio" is coffee to hot water plus ice, which is roughly the strength in the glass.
- **Units:** Fahrenheit is converted to °C and rounded. ml is copied as grams and marked "(ml in source)".
- **MISSING** means the source doesn't give the value. **DERIVED** means I worked it out from the source; the working is shown.
- **"Overpour can't show"** lists anything that doesn't fit today's recipe fields. In every recipe the ice can only go in a prep note today (see "How Overpour should handle ice" below).

---

## 1. Counter Culture: Flash Brew Pour-Over, 30 g / 335 g + 165 g ice

- **Author:** Jenna Gotthelf, Counter Culture Coffee
- **Source:** "Flash Brew Pour-Over": https://counterculturecoffee.com/pages/flash-brew. Undated.
- **Brewer:** any pour-over brewer, brewing into a carafe
- **Coffee:** 30 g
- **Hot water:** 335 g
- **Ice:** 165 g in the carafe, plus more ice in the glass
- **Brew ratio:** 1:11 (given). **Total ratio:** 1:16.7 (DERIVED: 500 ÷ 30)
- **Total time:** about 3:00
- **Prep notes:**
  - Water: 93°C (200°F in source)
  - Grind: medium-fine, like table salt
  - Rinse the filter and discard the rinse water. Put 165 g of ice in the carafe.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom: pour 30 g | 30 g |
| 0:30 | Pour in circles to 100 g | 100 g |
| 1:00 | Pour in circles to 200 g, once the level has dropped about 1 cm | 200 g |
| 1:30 | Keep pouring in circles, every 30 seconds or whenever the level drops about 1 cm, to 335 g | 335 g |

- **Overpour can't show:** the ice. The last step is "keep pouring every 30 seconds" until 335 g; it fits as one step whose note says so.
- **In brief:** a complete, timed recipe from a roaster already in the app, with a named author. The clearest fit for Overpour.

## 2. Equator Coffees: Flash Brew in a Chemex, 40 g / 390 g + 290 g ice

- **Author:** MISSING (Equator Coffees guide)
- **Source:** "Flash Brew Coffee Recipe": https://www.equatorcoffees.com/blogs/guides/flash-brew. Undated.
- **Brewer:** Chemex (8-cup). The page says the same method works on a V60 or Origami into an iced carafe.
- **Coffee:** 40 g
- **Hot water:** 390 g
- **Ice:** 290 g in the bottom of the Chemex
- **Brew ratio:** 1:9.8 (DERIVED: 390 ÷ 40). **Total ratio:** 1:17 (given; 680 ÷ 40)
- **Total time:** 4:00–5:00, when the filter stops dripping
- **Prep notes:**
  - Water: 96°C, "just off the boil" (205° in source, no unit given; read as °F)
  - Grind: medium-coarse, about the centre setting of most grinders
  - Put the ice in the Chemex first. Don't rinse the filter (the rinse water would land on the ice). Level the bed.
  - Too fast: grind finer. Over 5 minutes: grind coarser.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom: pour 90 g into the centre | 90 g |
| 0:45 | Pour 100 g, centre outwards and back, off the filter edge | 190 g |
| 2:00 | Pour 100 g | 290 g |
| 3:00 | Pour the last 100 g, then let it drip through | 390 g |

- **Overpour can't show:** the ice. Note that the ice is 43% of the liquid, the most of any recipe here.
- **In brief:** a complete, timed batch recipe (about 680 g in the jug) that fits next to the two Counter Culture Chemex recipes.

## 3. La Cabra: Iced Coffee on a V60, 18 g / 180 g + 60 g ice

- **Author:** MISSING (La Cabra brew guide)
- **Source:** "Iced Coffee": https://us.lacabra.com/pages/icedcoffee-brew-guide. Undated.
- **Brewer:** Hario V60 with a paper filter
- **Coffee:** 18 g
- **Hot water:** 180 g
- **Ice:** 60 g in the pitcher, then served over a glass of ice
- **Brew ratio:** 1:10. **Total ratio:** 1:13.3 (DERIVED: 240 ÷ 18)
- **Total time:** 2:30
- **Prep notes:**
  - Water: 96°C
  - Grind: medium-fine
  - Rinse the filter; don't warm the pitcher. Put 60 g of ice in the pitcher.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom: pour 60 g | 60 g |
| 0:45 | Pour 60 g | 120 g |
| 1:30 | Pour the last 60 g; it should be drained by 2:30 | 180 g |

- **Overpour can't show:** the ice. The page's last step says "pour out", which reads as a typo for "pour in"; I followed the sense.
- **In brief:** three equal pours every 45 seconds, complete and easy to time. It uses much less ice and relies on the serving glass for the rest, so it's the strongest cup here.

## 4. Kiss the Hippo: Japanese Iced Coffee, 21 g / 150 g + 150 g ice

- **Author:** MISSING (Kiss the Hippo, "Coffee Stories" journal)
- **Source:** "Japanese Iced Coffee: How We Brew It", 1 August 2026: https://kissthehippo.com/blogs/news/japanese-iced-coffee-how-we-brew-it
- **Brewer:** Kalita Wave 185 (as in their London cafés). The page says a V60 works the same way.
- **Coffee:** 21 g
- **Hot water:** 150 g
- **Ice:** 150 g in the server, plus two ice cubes in the glass
- **Brew ratio:** 1:7.1 (DERIVED: 150 ÷ 21). **Total ratio:** 1:14.3 (DERIVED: 300 ÷ 21)
- **Total time:** 1:45–2:15
- **Prep notes:**
  - Water: 95°C
  - Grind: medium-fine, a little finer than for a hot pour-over
  - Rinse the filter, discard the rinse water, put 150 g of ice in the server. Level the bed.
  - If it runs fast, stir a little more.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom: pour 40 g and stir gently | 40 g |
| 0:30 | Pour the remaining 110 g slowly in spiral pulses | 150 g |

- **Overpour can't show:** the ice. The pulses in the main pour have no times, so they live in the note.
- **In brief:** a recent café recipe with a half-and-half split of hot water and ice, simple and complete. The most concentrated brew here, so the ice matters most.

## 5. Kurasu Kyoto: Hario V60 Switch Iced Coffee, 15 g / 140 g + 150 g ice

- **Author:** Lisa Akiyama and Runatsu, Kurasu Ebisugawa (Kyoto)
- **Source:** "Hario V60 Switch Iced Coffee Recipe", 19 November 2024: https://kurasu.kyoto/blogs/recipe/new-hario-v60-switch-iced-coffee-recipe
- **Brewer:** Hario V60 Switch
- **Coffee:** 15 g (20 g for older beans)
- **Hot water:** 140 g
- **Ice:** 150 g, "or as much as fits" in the server
- **Brew ratio:** 1:9.3 (DERIVED: 140 ÷ 15). **Total ratio:** 1:19.3 (DERIVED: 290 ÷ 15)
- **Total time:** 1:45–2:00
- **Prep notes:**
  - Water: 95°C
  - Grind: medium (Fellow Ode 6.1)
  - Rinse the filter. Start with the switch closed.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Pour 40 g slowly in circles round the centre, switch closed | 40 g |
| 0:40 | Pour 100 g | 140 g |
| 1:00 | Open the switch and let it drain | 140 g |

- **Overpour can't show:** the ice, which here goes in **after** brewing: the coffee drains into an empty server, then you add the ice and stir until cold. It is iced pour-over, but not brewed straight onto ice. The page gives the second pour as 0:40–1:00; I put the switch opening at 1:00 (DERIVED). Non-pour steps keep the previous total, as the UFO Switch recipe already does.
- **In brief:** an immersion-style iced recipe from the same Kurasu that tops the roaster shortlist, and a second Switch recipe for the library.

## 6. Bongo Java: Flash Chilled Pour Over, 30 g / 250 g + 150 g ice

- **Author:** MISSING (Bongo Java, Nashville)
- **Source:** "Flash Chilled Pour Over": https://www.bongojava.com/pages/pour-over. Undated.
- **Brewer:** a pour-over dripper with a paper filter (it names Kalita Wave or Chemex)
- **Coffee:** 30 g
- **Hot water:** 250 g
- **Ice:** 150 g in the carafe or mug
- **Brew ratio:** 1:8.3 (DERIVED: 250 ÷ 30). **Total ratio:** 1:13.3 (DERIVED: 400 ÷ 30)
- **Total time:** about 2:30–3:00
- **Prep notes:**
  - Water: about 96°C (205°F in source), just off the boil
  - Grind: medium, like coarse sand
  - Rinse the filter, discard the rinse water, put the ice in the carafe.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom: pour 60 g, wetting all the grounds | 60 g |
| 0:30 | Pour the remaining 190 g slowly in circles, finishing at about 2:00 | 250 g |

- **Overpour can't show:** the ice. Swirl the carafe at the end to mix in the melted ice.
- **In brief:** simple and complete, but the brewer is open and it is close in shape to Kiss the Hippo's recipe with a bigger dose.

---

## How Overpour should handle ice

**Today** a recipe has one `water` amount. The steps' targets must rise to it, the detail screen shows COFFEE and WATER, and scaling (`scaleRecipe` and `doseForWater` in `src/recipe-scale.js`) multiplies `water` and every step target by the same factor. The ratio shown is `water ÷ coffee`.

**Option A: a prep note only** ("Ice: 165 g in the carafe"). It needs no code, and every recipe above can be entered today with `water` = the hot water. But:
- the ice doesn't scale: change 30 g to 20 g of coffee and the water drops to 223 g while the note still says 165 g, which makes a much weaker drink;
- the ratio shown is the brew ratio (1:7 to 1:11), which looks wrong next to the hot recipes' 1:16;
- the water field would scale the dose to a hot-water amount, while users usually think of an iced cup by its total size.

A note is fine for a first iced recipe, but not for several.

**Option B (recommended): an optional `ice` field in grams.**
1. **Data:** add `ice?: number` to the recipe type (`src/types.js`). `water` stays the hot water, so step targets, recipe validation and the brew timer don't change at all.
2. **Scaling:** in `scaleRecipe`, scale `ice` by the same factor and round it to whole grams. `doseForWater` keeps working on hot water.
3. **Detail screen:** when `ice` is set, show a third figure, ICE, next to COFFEE and WATER, and label the ratio as total (coffee to water plus ice) with the brew ratio after it, e.g. "1:16.7 (1:11 brew)". During brewing, show the ice once in prep ("Put 165 g of ice in the carafe"), filled in from the scaled value, so it changes with the dose.
4. **Editor:** an optional "Ice (g)" field; empty means a hot recipe. It must be a positive number when given.
5. **Backup and share:** the backup file already copies every recipe field (`storedForm` in `src/backup.js` only removes `builtIn`), so `ice` survives export and import with no format change; a test should still cover it. The editor's validation (`validateRecipeForm`) builds the saved recipe field by field, so it must add `ice` too. The share page can show the ice in its summary.
6. **Library:** an "Iced" filter or badge is a small addition once the field exists.

One open question for Kevin: Kurasu's Switch recipe (5) adds the ice **after** brewing. With option B the same field works; the prep line would just read "add after brewing" from the recipe's own note.

## Ranked shortlist

1. **Counter Culture Flash Brew (recipe 1):** complete, timed, with a named author, from a roaster already in the app. The best first iced recipe.
2. **La Cabra V60 Iced (recipe 3):** three equal pours every 45 seconds, simple to follow on the timer; a small 18 g cup with little ice in the jug.
3. **Equator Chemex Flash Brew (recipe 2):** complete and timed, a batch for two or three glasses, and the only iced Chemex.
4. **Kiss the Hippo Japanese Iced (recipe 4):** recent (August 2026), complete, half hot water and half ice; only two steps.
5. **Kurasu V60 Switch Iced (recipe 5):** dated and credited, a second Switch recipe, but the ice goes in after brewing, so it is not strictly brewed onto ice.
6. **Bongo Java Flash Chilled (recipe 6):** complete but generic, with no named brewer, and close to recipe 4.

**My suggestion:** start with recipe 1 alone and a prep note (option A) if Kevin wants an iced recipe quickly; add the `ice` field (option B) before adding a second one, so that scaling stays honest.
