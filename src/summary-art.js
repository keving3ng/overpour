import cat from './art/cat.svg?raw';
import garden from './art/garden.svg?raw';
import pour from './art/pour.svg?raw';
import sunrise from './art/sunrise.svg?raw';
import table from './art/table.svg?raw';
import tiles from './art/tiles.svg?raw';

/**
 * @typedef {object} SummaryLine
 * @property {string} start
 * @property {string} emphasis
 */

const SCENES = { sunrise, table, pour, cat, tiles, garden };

/** @type {keyof typeof SCENES} */
const ACTIVE_SCENE = 'sunrise';

export const SUMMARY_SCENE = SCENES[ACTIVE_SCENE];

/** @type {SummaryLine[]} */
export const ANYTIME_LINES = [
  { start: 'Thanks for', emphasis: 'brewing.' },
  { start: 'Sit back and', emphasis: 'enjoy.' },
  { start: 'See you', emphasis: 'next time.' },
];

/** @type {SummaryLine[]} */
export const MORNING_LINES = [
  { start: 'Have a good', emphasis: 'morning.' },
];

export const MORNING_START_HOUR = 5;
export const MORNING_END_HOUR = 12;
