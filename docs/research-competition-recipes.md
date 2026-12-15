# Brewers Cup recipes worth adding to Overpour

Research for POUR-52, 2026-12-15. This is research only: nothing in the app changes. Each recipe Kevin picks becomes its own ticket.

## What I searched and what I left out

- **Searched for:** World Brewers Cup (WBrC) champions and finalists, and national Brewers Cup champions, whose recipe is published somewhere readable. That means a roaster, an equipment maker or a coffee magazine. I didn't use Instagram and nothing needed a sign-in.
- **Already in the app, so left out:**
  - Tetsu Kasuya 4:6 (2016)
  - Tetsu Kasuya 10-Pour
  - Chad Wang V60 (2017)
  - the 2026 champion's UFO Switch recipe
- **Sibling tickets:** no other search ticket had a document on `main` when I wrote this, so I couldn't check for overlap. Recipes here may repeat ones in the sibling documents.
- **Not usable:**
  - Du Jianing (2019 champion): the Barista Magazine interview describes her grinding twice and brewing on an Origami, but gives no dose, water or pours.
  - Sam Corra, Stathis Koremtas, Constantin Hoppenz and Michael Manhart (2017 WBrC, in the Sprudge round-up): only dose and water are given, with no pour schedule.
  - European Coffee Trip has interviews with Wölfl and Fukahori, but its pages refused automated reads (HTTP 403). I couldn't open them, so I don't cite them.

## How to read the entries

- **Times** are when each step starts, counted from when the timer starts (m:ss). **Water** is the running total in grams, matching how Overpour's steps store `target`.
- **Units:** several sources give water in ml rather than grams. For water at brewing temperature, 1 ml is close enough to 1 g, so I've copied the ml figure as grams and marked it "(ml in source)".
- **MISSING** means the source doesn't give the value. **DERIVED** means I worked it out from what the source says, such as adding up pour sizes or durations; the working is shown next to it.
- **"Overpour can't show"** lists anything that doesn't fit today's recipe fields. Today a step has one start time and one water total, a temperature can only go in the prep notes, and a step that adds no water keeps the previous total.

---

## 1. Martin Wölfl: 2024 World Brewers Cup winner (Orea V4)

- **Author:** Martin Wölfl (Austria), Wildkaffee
- **Sources:**
  - The roaster he competes for: https://wild-kaffee.com/en/pages/filter-coffee-recipes-martin-woelfl ("Brewers Cup Series – World Champion Recipes")
  - The brewer's maker: https://www.orea.uk/guides-v4 (the recipe card "The CHAMP")
- **Coffee:** 17 g
- **Water:** 270 g (ml in both sources)
- **Total time:**
  - Orea: drink at 2:30–3:00.
  - Wildkaffee: the last pour ends by 2:00 and no total time is given.
- **Prep notes:**
  - Water: 93°C
  - Grind: 630 microns (Orea calls this medium-coarse). No grinder or setting is named.
  - Brewer:
    - Orea: V4 Narrow with the Fast bottom, plus a Melodrip on every pour.
    - Wildkaffee: Orea V4 with the Fast bottom, and no Melodrip mentioned.
  - Filter: Sibarist FAST (Orea specifies the FAST Flat)
  - Pour speed: Orea says to pour quickly, at about 6 g per second.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom | 60 g |
| 0:30 (Orea) / ends by 0:40 (Wildkaffee) | Pour 2 | 120 g |
| 1:20 (Orea) / ends by 1:20 (Wildkaffee) | Pour 3 | 170 g |
| 2:00 (Orea) / ends by 2:00 (Wildkaffee) | Pour 4 | 270 g |

- **Where the sources disagree:**
  - Orea gives the time each pour **starts**.
  - Wildkaffee's wording is "pour … until" a time, so its times may be when each pour **ends**. With that reading, the bloom lasts about 30 seconds and the second pour must finish by 0:40.
  - Only Orea mentions the Melodrip.
- **Overpour can't show:** nothing blocks it. The Melodrip would only be a prep note.
- **In brief:** a fast, four-pour recipe on a flat-bottomed brewer. The bloom is large (60 g) and the last pour is the biggest (100 g).

## 2. George Jinyang Peng: 2025 World Brewers Cup winner (Solo dripper)

- **Author:** George Jinyang Peng
- **Source:** Sprudge, "How To Brew Coffee Like The 2025 World Brewers Cup Champion", 20 May 2025: https://sprudge.com/how-to-brew-coffee-like-the-2025-world-brewers-cup-champion-338576.html
- **Coffee:** 15 g
- **Water:** 210 g (ml in source). Separately, 80 g of hot water preheats the brewer; that water isn't counted in the 210 g.
- **Total time:** 1:45
- **Prep notes:**
  - Water: two temperatures. The first 120 g is at 205°F (about 96°C) and the last 90 g at 176°F (80°C). Mineral water at 40 ppm TDS.
  - Grind: medium. The source says Peng used 11 clicks on an "FM grinder".
  - Equipment: Solo dripper, Melodrip for the last pour, gooseneck kettle, scale.
  - Preheat: pour 80 g of 205°F water through the brewer and the filter first. Run water through the kettle spout to heat it as well.
  - Serving: a cup preheated to 104°F (40°C).
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom: slow pour, three small circles, about 6 s | 30 g |
| 0:30 | Second pour, about 10 s | 120 g |
| 1:10 | Third pour through the Melodrip, at 80°C | 210 g |
| 1:45 | Drawdown finished | 210 g |

- **Overpour can't show:**
  - **The temperature change partway through the brew.** A second kettle at 80°C is needed for the last step, and Overpour has only one temperature line in the prep notes. The change could go in the step's note.
  - The 80 g preheat is a step before the timer starts.
- **In brief:** a very short brew (1:45). The temperature drop for the final pour sets it apart from everything in the library.

## 3. Carlos Medina: 2023 World Brewers Cup winner (Origami)

- **Author:** Carlos Medina (Chile)
- **Sources:**
  - Wildkaffee's world champion recipes page: https://wild-kaffee.com/en/pages/filter-coffee-recipes-martin-woelfl
  - Slow Pour Supply's recipe recap: https://www.slowpoursupply.co/blogs/brew-recipes/recipe-recap-carlos-medina-s-representing-chile-world-brewers-cup-champion-recipe

  Both are secondary sources. I didn't find a page by Medina himself or by his roaster.
- **Coffee:** 15.5 g
- **Water:** 250 g (ml on Wildkaffee, grams on Slow Pour)
- **Total time:** 2:40 (Slow Pour). Wildkaffee gives no total time.
- **Prep notes:**
  - Water: 91°C. Slow Pour adds 65 ppm, equal parts calcium and magnesium.
  - Grind: MISSING
  - Brewer:
    - Wildkaffee: Origami dripper.
    - Slow Pour: Origami Air S with a conical filter.
- **Steps:** both sources describe five equal pours of 50 g, one every 30 seconds. Slow Pour adds that each pour spirals out and back in, with 30 seconds of "silent time" between pours. The start times below are DERIVED from that.

| Start | Step | Water total |
|---|---|---|
| 0:00 | Pour 1 | 50 g |
| 0:30 | Pour 2 | 100 g |
| 1:00 | Pour 3 | 150 g |
| 1:30 | Pour 4 | 200 g |
| 2:00 | Pour 5, then drain to about 2:40 | 250 g |

- **Where the sources disagree:**
  - Slow Pour's 30 seconds of silence **between** pours, if each pour itself takes time, would push the later pours past the 0:30-interval times above.
  - Slow Pour also says Medina stirred the coffee, but not when.
- **Overpour can't show:** the stir has no time or water amount. Otherwise this recipe fits Overpour exactly.
- **In brief:** the simplest champion recipe here. Five equal pulses on a fixed clock make it easy to brew at home.

## 4. Matt Winton: 2021 World Brewers Cup winner (V60 five-pour)

- **Author:** Matt Winton (Switzerland)
- **Sources:**
  - The original is Hario's own video, "[HARIO] V60 Five-Pour Recipe - Matt Winton (World Brewers Cup Champion)", 23 Sep 2022: https://www.youtube.com/watch?v=YIC-2nFQ7vM. The video's description lists the gear. I couldn't read the recipe numbers from the video itself, because no transcript was available.
  - The numbers below come from a write-up of that recipe: https://honestcoffeeguide.com/brew-recipes/matt-winton-v60-five-pour/
- **Coffee:** 20 g
- **Water:** 300 g
- **Total time:** the write-up lists both "6m 50s" (in its summary box) and a final drawdown wait of 3:30. These two figures don't agree, and the write-up never states when the last pour starts.
- **Prep notes:**
  - Water: 93°C for the bloom, then about 88°C for the later pours. You can use two kettles, or one electric kettle left off its base.
  - Grind: medium. MISSING a grinder or setting.
  - Equipment:
    - The write-up names a Hario metal V60 size 02.
    - The Hario video's gear list names a metal V60 02 with **size 01** filter paper.
  - Balanced mineral water.
- **Steps:** five equal pours. The 60 g size is DERIVED: 300 g ÷ 5, and the write-up says every pour is the same size. Each pour comes after about 30 seconds, or when the bed runs dry.

| Start | Step | Water total |
|---|---|---|
| 0:00 | Pour 1 · Bloom | 60 g |
| MISSING (after about a 30 s wait) | Pour 2 | 120 g |
| MISSING | Pour 3 | 180 g |
| MISSING | Pour 4 | 240 g |
| MISSING | Pour 5 | 300 g |

- **Overpour can't show:**
  - The pours are timed by when the bed drains, not by the clock.
  - The temperature drops between pours.
  - Pouring "from a height" for agitation can only go in a note.
- **Before building:** the step times would have to come from watching Hario's video.
- **In brief:** the most famous V60 champion recipe after Kasuya's, but it needs the step times from the video before it can be built.

## 5. Shih Yuan (Sherry) Hsu: 2022 World Brewers Cup winner (Orea V3)

- **Author:** Shih Yuan Hsu (Taiwan)
- **Source:** Wildkaffee's world champion recipes page: https://wild-kaffee.com/en/pages/filter-coffee-recipes-martin-woelfl. This is a secondary source; I found no page by Hsu herself.
- **Coffee:** 14 g
- **Water:** 200 g (ml in source)
- **Total time:** MISSING
- **Prep notes:**
  - Water: 70°C for the first pour, then 95°C for the other three.
  - Grind: MISSING
  - Brewer: Orea V3, with a Kalita 185 filter.
- **Steps:** four pours of 50 g, one every 30 seconds. The start times are DERIVED from that.

| Start | Step | Water total |
|---|---|---|
| 0:00 | Pour 1 at 70°C | 50 g |
| 0:30 | Pour 2 at 95°C | 100 g |
| 1:00 | Pour 3 at 95°C | 150 g |
| 1:30 | Pour 4 at 95°C | 200 g |

- **Overpour can't show:** the change from a cool first pour to hot water (two kettles). There's also no total time to put on the card.
- **In brief:** it opens with a cool 70°C pour, which no recipe in the library does.

## 6. Mikaela Wallgren: 2016 Finnish Brewers Cup champion, World Brewers Cup runner-up (Kalita Wave)

- **Author:** Mikaela Wallgren (Finland, The Coffee Collective)
- **Source:** Barista Magazine, "Brewing Experiments: Mikaela Wallgren's 2016 World Brewers Cup Championship Recipe", Joshua Dusk-Peebles, 5 Oct 2016: https://baristamagazine.com/brewing-experiments-mikaela-wallgrens-2016-world-brewers-cup-championship-recipe
- **Coffee:** 15 g after sieving. Grind 17–18 g, then sift out the fines.
- **Water:** 250 g
- **Total time:** 2:35. Remove the brewer then.
- **Prep notes:**
  - Water: 96°C (205°F)
  - Grind: medium-fine. She used 6.3 on an EK43. The writer, brewing at home, got his best results at 12–14 on a Baratza Encore.
  - Brewer: Kalita Wave 155 with a white paper filter. Rinse the filter well and pour away the rinse water. A flow restrictor on the kettle is suggested.
  - Sift out the fines before brewing.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom: spiral pour over 10 s | 30 g |
| 0:30 | One slow, continuous spiral pour, reaching the total at 1:45 | 250 g |
| 2:35 | Remove the brewer | 250 g |

- **Overpour can't show:**
  - "Reach 250 g by 1:45" is a pour pace. Overpour shows the start time and the target, so the 1:45 can only go in the note.
  - Sifting is a prep step.
- **In brief:** the library's first Kalita Wave champion recipe. One long, slow pour after the bloom.

## 7. Dylan Siemens: 2017 US Brewers Cup champion (Kalita Wave 185)

- **Author:** Dylan Siemens (USA, Onyx Coffee Lab)
- **Source:** Gear Patrol, "This Is the Best Cup of Coffee in America — Here's How to Make It", Emily Singer, 2 May 2017 (updated 25 Aug 2022): https://www.gearpatrol.com/food/a352023/dylan-siemans-brewers-cup-formula/
- **Coffee:** 25 g
- **Water:** the article states 370 g in total, but its five pours add up to 360 g. Both figures are shown; I couldn't tell which is right.
- **Total time:** 2:30. Drain for about 45 seconds after the last pour.
- **Prep notes:**
  - Water: 202°F (about 94°C) in the kettle, falling to about 196°F by the end. Preheat the dripper with 200°F water.
  - Water recipe: one packet of Third Wave Water in a gallon of distilled water.
  - Grind: medium-fine, EK43 setting 6
  - Brewer: Kalita Wave 185 (ceramic) with a Kalita 185 paper filter
  - The article also gives a bed temperature for each pour. That's left out here.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom, stir three times | 70 g |
| 0:40 | Pour 2 | 180 g |
| 1:00 | Pour 3 | 250 g |
| 1:15 | Pour 4 | 320 g |
| 1:45 | Pour 5 | 360 g (article's stated total: 370 g) |

- **Also published:** a newer, simpler home version of Siemens's method is on Fellow's blog, at https://fellowproducts.com/blogs/learn/master-brew-class-with-dylan-siemens-onyx-x-fellow. It uses 17 g to 275 g: a 40 g bloom at 0:00, to 200 g at 0:45, then to 275 g at 1:30, drained by 2:45. That isn't his competition recipe, but it may be the better one to add.
- **Overpour can't show:**
  - The bloom stir has no timing.
  - The 360 g vs 370 g disagreement has to be settled before building, because a step target can't be "unknown".
- **In brief:** a bigger, two-cup-sized brew from a US national champion, on the larger Kalita.

## 8. Petra Střelecká: 2017 World Brewers Cup competitor for the Czech Republic (V60)

- **Author:** Petra Střelecká (Czech Republic, Industra Coffee)
- **Source:** Sprudge, "6 Coffee Recipes From The World Brewers Cup", Zac Cadwalader, 19 Jul 2017: https://sprudge.com/6-recipes-from-the-2017-world-brewers-cup-123165.html
- **Coffee:** 14.8 g
- **Water:** 250 g (ml in source)
- **Total time:** MISSING
- **Prep notes:**
  - Water: 95°C
  - Grind: MISSING
  - Brewer: plastic Hario V60. Filter MISSING.
- **Steps:** pulse-pour 50 g every 30 seconds. The five pours and their start times are DERIVED from 250 g ÷ 50 g.

| Start | Step | Water total |
|---|---|---|
| 0:00 | Pour 1 | 50 g |
| 0:30 | Pour 2 | 100 g |
| 1:00 | Pour 3 | 150 g |
| 1:30 | Pour 4 | 200 g |
| 2:00 | Pour 5 | 250 g |

- **Overpour can't show:** the card has no total time to show, because the source gives none.
- **In brief:** a hotter V60 take on the same pulse pattern as Medina's. It adds little if Medina's recipe goes in.

## 9. Emi Fukahori: 2018 World Brewers Cup winner (Goat Story GINA)

- **Author:** Emi Fukahori (Switzerland, MAME)
- **Source:** BeanScene, "Meet the 2018 World Brewers Cup Champion: Emi Fukahori", Ethan Miller, 16 Jan 2019: https://www.beanscenemag.com.au/meet-the-world-brewers-cup-champion-emi-fukahori
- **Coffee:** 17 g
- **Water:** 220 g
- **Total time:** 2:30, DERIVED by adding the four phases (45 s + 1 min + 45 s + 25 s).
- **Prep notes:**
  - Water: two temperatures, 80°C and 95°C (see the steps)
  - Grind: MISSING
  - Brewer: GINA by Goat Story, used with its valve both closed (immersion) and open (drip)
- **Steps:** the start times and totals are DERIVED from the phase lengths and amounts in the source.

| Start | Step | Water total |
|---|---|---|
| 0:00 | Immersion: valve closed, 50 g at 80°C, 45 s | 50 g |
| 0:45 | Drip: valve open, 100 g at 95°C, 1 min | 150 g |
| 1:45 | Immersion: valve closed, 70 g at 80°C, 45 s | 220 g |
| 2:30 | Drip: open the valve to drain for 25 s, then stop | 220 g |

- **Overpour can't show:**
  - Opening and closing the valve. That works the way the UFO Switch recipe's open and close steps do today.
  - **Two kettles at different temperatures, switching back and forth.**
  - The source doesn't say exactly when the last drip phase ends, and it doesn't say whether the 2:30 time includes the drain.
- **In brief:** a mixed immersion and drip method on uncommon gear. Interesting, but hard to follow at home.

## 10. Becca Woodard: 2018 US Brewers Cup champion (Walküre Bayreuth)

- **Author:** Becca Woodard (USA, George Howell Coffee)
- **Source:** Barista Magazine, "Brewers Cup Champ Becca Woodard Shares Her Winning Technique, Recipe", Ashley Rodriguez, 14 May 2018: https://www.baristamagazine.com/becca-woodards-winning-brewers-cup-recipe/
- **Coffee:** 14 g
- **Water:** 235 g. The source calls this the "yield", but in its description 235 g is the water poured in.
- **Total time:** 3:15–3:30 until it has fully drained
- **Prep notes:**
  - Water: temperature MISSING
  - Grind: medium-fine. No grinder or setting is given.
  - Brewer: Walküre Bayreuth, a ceramic brewer whose grid holds the grounds, with no paper filter
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom, then shake the middle chamber to wet all the grounds | 40 g |
| 0:30 | One very slow pour, reaching the total at 2:30 | 235 g |
| 3:15 | Drawdown finished (3:15–3:30) | 235 g |

- **Overpour can't show:**
  - A pour pace again: "reach 235 g at 2:30".
  - The water temperature is missing.
  - The brewer is rare, so few users could brew this.
- **In brief:** the only brewer here with no paper filter. A curiosity more than an everyday recipe.

---

## Ranked shortlist

1. **Martin Wölfl, 2024 (Orea V4):** a recent champion with a source from the brewer's maker. Fits Overpour's steps cleanly, and adds the library's first flat-bed Orea recipe.
2. **George Peng, 2025 (Solo):** last year's champion, and a very quick 1:45 brew. Its cooler final pour is new to the library; the temperature change goes in a note.
3. **Carlos Medina, 2023 (Origami):** five 50 g pours on the clock. The easiest champion recipe to follow, and it fits Overpour exactly.
4. **Matt Winton, 2021 (V60 five-pour):** a well-known champion V60 method. Needs the step times taken from Hario's video first.
5. **Sherry Hsu, 2022 (Orea V3):** opens with a cool 70°C pour, a new idea for the library. Total time and grind are missing.
6. **Mikaela Wallgren, 2016 (Kalita Wave 155):** a bloom and one long slow pour. Adds a Kalita Wave champion recipe, though the "reach it by 1:45" pace sits in a note.
7. **Dylan Siemens, 2017 US (Kalita 185):** a larger two-cup brew. The 360 g vs 370 g total needs settling first, or use his simpler Fellow home version.
8. **Petra Střelecká, 2017 (V60):** a hotter V60 version of Medina's pulse pattern. Mostly redundant if Medina goes in.
9. **Emi Fukahori, 2018 (GINA):** a striking immersion/drip mix with two temperatures. It needs a rare brewer and lots of notes.
10. **Becca Woodard, 2018 US (Walküre):** no paper filter and a rare brewer, and the water temperature is missing.

**Feature gaps the list exposes**, any of which could become its own ticket:
- a temperature on each step (Peng, Hsu, Winton, Fukahori)
- steps timed by "when the bed drains" instead of the clock (Winton)
- a "reach this weight by" time for slow continuous pours (Wallgren, Woodard)
