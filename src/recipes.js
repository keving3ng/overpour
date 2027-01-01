/** @typedef {import('./types.js').Recipe} Recipe */

export const DEFAULT_RECIPE_ID = 'daily';

/** @type {Recipe[]} */
export const builtInRecipes = [
  {
    id: 'daily',
    name: 'Tetsu Kasuya 4:6',
    brewer: 'Hario V60',
    coffee: 20,
    water: 300,
    time: '3:30',
    description:
      'The 2016 World Brewers Cup champion’s 4:6 method. A smaller first pour than second is the sweeter-leaning starting point; reversing them ' +
      'shifts the balance toward acidity. Coarse grounds and five pours divide the rest for strength.',
    prep: [
      'Water: 92°C',
      'Grind: coarse',
      'Use a V60; let the bed drain between pours',
    ],
    source: {
      author: 'Hario UK',
      url: 'https://www.hario.co.uk/blogs/hario-ambassadors/hario-v60-recipe-interview-with-hario-ambassador-tetsu-kasuya',
    },
    steps: [
      { title: 'Pour 1 · Bloom', at: 0, note: 'Smaller than the next pour, for a sweeter cup.', target: 50 },
      { title: 'Pour 2', at: 45, note: 'This completes the first 40% of the water.', target: 120 },
      { title: 'Pour 3', at: 90, note: 'The other 60% goes in as three equal pours.', target: 180 },
      { title: 'Pour 4', at: 130, note: '', target: 240 },
      { title: 'Pour 5', at: 160, note: 'Let it drain, then take the dripper off at 3:30.', target: 300 },
    ],
  },
  {
    id: 'clean',
    name: 'Ozone Kalita Wave',
    brewer: 'Kalita Wave 155',
    coffee: 15,
    water: 250,
    time: '3:00',
    description: 'Ozone Coffee’s one-cup recipe for the small Kalita Wave: a bloom and two equal pours, each starting in circles and ending in the centre.',
    prep: [
      'Water: 93°C',
      'Grind: medium, a little coarser than for a V60',
      'Rinse the filter and level the coffee',
    ],
    source: { author: 'Ozone Coffee', url: 'https://ozonecoffee.co.uk/pages/kalita-wave-brew-guide' },
    steps: [
      { title: 'Bloom', at: 0, note: 'Pour in gentle circles.', target: 50 },
      { title: 'Pour 2', at: 30, note: 'Pour the first half in circles, the rest into the centre.', target: 150 },
      { title: 'Pour 3', at: 70, note: 'Pour the same way, then let it drain. Done by 2:30 to 3:00.', target: 250 },
    ],
  },
  {
    id: 'bright',
    name: 'Partners Origami',
    brewer: 'Origami M',
    coffee: 16,
    water: 275,
    time: '2:30',
    description: 'Partners Coffee’s one-cup recipe for the Origami dripper: a bloom and three short pours of about 10 seconds each.',
    prep: [
      'Water: 93–96°C',
      'Grind: medium',
      'Rinse the filter; a cone or a wave filter both work',
    ],
    source: { author: 'Partners Coffee', url: 'https://help.partnerscoffee.com/en-US/origami-dripper-m-recipe-1664846' },
    steps: [
      { title: 'Bloom', at: 0, note: '', target: 45 },
      { title: 'Pour 2', at: 40, until: 50, note: '', target: 115 },
      { title: 'Pour 3', at: 60, until: 70, note: '', target: 195 },
      { title: 'Pour 4', at: 100, until: 110, note: 'Then let it drain.', target: 275 },
    ],
  },
  {
    id: 'v60-30-500',
    name: 'James Hoffmann V60',
    brewer: 'Hario V60',
    coffee: 30,
    water: 500,
    time: '3:30',
    description:
      'James Hoffmann’s HARIO-published V60 recipe uses a bloom swirl, two main pours, then a gentle stir and final swirl to level the bed for an ' +
      'even finish. A clear, balanced baseline for a two-cup brew.',
    prep: [
      'Water: 97°C (especially useful for light roasts)',
      'Grind: fine-medium',
      'Rinse the filter; make a small well in the coffee',
    ],
    source: {
      author: 'Hario UK',
      url: 'https://www.hario.co.uk/blogs/hario-ambassadors/hario-v60-recipe-interview-with-hario-ambassador-james-hoffmann',
    },
    steps: [
      { title: 'Bloom', at: 0, note: 'Swirl the brewer until the coffee is evenly wet.', target: 60 },
      { title: 'Pour 2', at: 45, until: 75, note: '', target: 300 },
      { title: 'Pour 3', at: 75, until: 105, note: 'Pour more gently and keep the cone topped up.', target: 500 },
      { title: 'Stir, then swirl', at: 105, note: 'Stir once each way. Let it drain a little, swirl gently, then let it finish.', target: 500 },
    ],
  },
  {
    id: 'v60-15-250',
    name: 'James Hoffmann 1-Cup V60',
    brewer: 'Hario V60',
    coffee: 15,
    water: 250,
    time: '3:00',
    description: 'James Hoffmann’s “A Better 1 Cup V60 Technique”: five equal pours of 50 g with a short pause between them, and a swirl at each end.',
    prep: [
      'Water: just off the boil, especially for light roasts',
      'Grind: medium-fine',
      'Rinse the filter; make a small well in the coffee',
    ],
    source: { author: 'James Hoffmann', url: 'https://www.youtube.com/watch?v=1oB1oDrDkHM' },
    steps: [
      { title: 'Pour 1 · Bloom', at: 0, until: 10, note: 'Then swirl gently for 5 seconds.', target: 50 },
      { title: 'Pour 2', at: 45, until: 60, note: '', target: 100 },
      { title: 'Pour 3', at: 70, until: 80, note: '', target: 150 },
      { title: 'Pour 4', at: 90, until: 100, note: '', target: 200 },
      { title: 'Pour 5', at: 110, until: 120, note: '', target: 250 },
      { title: 'Swirl', at: 120, note: 'Swirl gently for 5 seconds, then let it drain.', target: 250 },
    ],
  },
  {
    id: 'chemex-45-750',
    name: 'Counter Culture Chemex',
    brewer: 'Chemex',
    coffee: 45,
    water: 750,
    time: '5:00',
    description:
      'Counter Culture Coffee’s 1:17 Chemex recipe for two large cups: a 30-second bloom, then a small pour about every 30 seconds. ' +
      'The thick filter makes a clear, light-bodied cup.',
    prep: [
      'Water: 200°F / 93°C',
      'Grind: medium-coarse; adjust it if the brew runs much faster or slower than 4–5 minutes',
      'Rinse the filter thoroughly and discard rinse water',
      'Use a 6-cup Chemex or larger',
    ],
    source: { author: 'Counter Culture Coffee', url: 'https://counterculturecoffee.com/pages/quick-easy-chemex' },
    steps: [
      { title: 'Bloom', at: 0, note: 'Wet all the grounds.', target: 100 },
      { title: 'Pour 2', at: 30, note: 'Pour in circles.', target: 200 },
      { title: 'Pour 3', at: 60, note: 'Start each pour once the water has dropped about 1 cm.', target: 300 },
      { title: 'Pour 4', at: 90, note: '', target: 400 },
      { title: 'Pour 5', at: 120, note: '', target: 500 },
      { title: 'Pour 6', at: 150, note: '', target: 600 },
      { title: 'Pour 7', at: 180, note: '', target: 700 },
      { title: 'Pour 8', at: 210, note: 'Then let it drain. Done by 4:00 to 5:00.', target: 750 },
    ],
  },
  {
    id: 'chemex-60-1000',
    name: 'Joe Coffee Chemex',
    brewer: 'Chemex',
    coffee: 50,
    water: 800,
    time: '5:00',
    description: 'Joe Coffee Company’s larger Chemex recipe: a 45-second bloom, then three big pours with time to drain between them.',
    prep: [
      'Water: 98°C',
      'Grind: coarse, like flaky sea salt',
      'Rinse the filter and discard the water',
    ],
    source: { author: 'Joe Coffee Company', url: 'https://joecoffeecompany.com/pages/chemex-brew-guide' },
    steps: [
      { title: 'Bloom', at: 0, until: 10, note: '', target: 100 },
      { title: 'Pour 2', at: 45, until: 75, note: 'Pour in circles from the centre out and back in.', target: 350 },
      { title: 'Pour 3', at: 105, until: 135, note: 'Keep the water about 2.5 cm below the top.', target: 600 },
      { title: 'Pour 4', at: 165, until: 210, note: 'Pour the same way, then let it drain. Done by 4:30 to 5:00.', target: 800 },
    ],
  },
  {
    id: 'v60-chad-wong',
    name: 'Chad Wang V60',
    brewer: 'Hario V60',
    coffee: 15,
    water: 250,
    time: '2:15',
    description: 'Chad Wang’s 2017 World Brewers Cup–winning V60 recipe: a 30g spiral bloom, then a single centre pour to 250g.',
    prep: [
      'Water: 93°C',
      'Grind: fine',
      'Equipment: glass V60 (Hario), gooseneck kettle (Fellow), filter press (Codale Workshop), grinder (Comandante)',
    ],
    source: { author: '@dailycafeclub', url: 'https://www.instagram.com/p/Dgpa6FTMmjD/' },
    steps: [
      { title: 'Bloom', at: 0, note: 'Pour in a spiral.', target: 30 },
      { title: 'Centre pour', at: 30, until: 75, note: 'Pour into the centre, then let it drain. Done by 2:00 to 2:15.', target: 250 },
    ],
  },
  {
    id: 'kasuya-10-pour',
    name: 'Tetsu Kasuya 10-Pour',
    brewer: 'Any pour-over',
    coffee: 20,
    water: 300,
    time: '3:30',
    description:
      'Tetsu Kasuya’s 10-pour method: a 30g bloom, then 30g every 15 seconds for ten pours in total, for big body and sweetness with almost no bitterness.',
    prep: [
      'Water: 95–96°C (203–205°F)',
      'Grind: very coarse',
    ],
    source: { author: '@obsorption', url: 'https://www.instagram.com/p/DfXxbq9J0Ei/' },
    steps: [
      { title: 'Pour 1 · Bloom', at: 0, note: '', target: 30 },
      { title: 'Pour 2', at: 30, note: '', target: 60 },
      { title: 'Pour 3', at: 45, note: '', target: 90 },
      { title: 'Pour 4', at: 60, note: '', target: 120 },
      { title: 'Pour 5', at: 75, note: '', target: 150 },
      { title: 'Pour 6', at: 90, note: '', target: 180 },
      { title: 'Pour 7', at: 105, note: '', target: 210 },
      { title: 'Pour 8', at: 120, note: '', target: 240 },
      { title: 'Pour 9', at: 135, note: '', target: 270 },
      { title: 'Pour 10', at: 150, note: 'Then let it drain. Done by 3:00 to 3:30.', target: 300 },
    ],
  },
  {
    id: 'one-pour-15-225',
    name: 'One Pour',
    brewer: 'Any pour-over',
    coffee: 15,
    water: 225,
    time: '1:15',
    description: 'Jun’s one-pour recipe (Fix My Brew, episode 22): all 225g of water in a single pour, for a total brew time of 1:15.',
    prep: [
      'Water: 93°C',
      'Grind: 8 (K-Ultra)',
    ],
    source: { author: '@brewwithjun', url: 'https://www.instagram.com/p/Dd87c_NCtSx/' },
    steps: [
      { title: 'Single pour', at: 0, note: 'Pour all the water in one go, then let it drain.', target: 225 },
    ],
  },
  {
    id: 'ufo-switch-15-200',
    name: '2026 WBrC Champion UFO Switch',
    brewer: 'UFO + Switch',
    coffee: 15,
    water: 200,
    time: '2:10',
    description:
      'The 2026 World Brewers Cup champion’s recipe from @nasjaafar, brewed by Jun (episode 23) on a UFO dripper with a Switch base: ' +
      '100g with the switch open, then 100g with it closed, opened again at 2:00. Ratio 1:13.3.',
    prep: [
      'Water: 92°C',
      'Grind: 7.7 (K-Ultra), around 700 microns',
    ],
    source: { author: '@brewwithjun', url: 'https://www.instagram.com/p/Dfrtig0io9T/' },
    steps: [
      { title: 'Pour 1', at: 0, note: 'Pour in circles with the switch open.', target: 100 },
      { title: 'Close the switch', at: 58, note: '', target: 100 },
      { title: 'Pour 2', at: 60, note: 'Keep the switch closed.', target: 200 },
      { title: 'Open the switch', at: 120, note: 'Let it drain for 10 seconds.', target: 200 },
    ],
  },
];
