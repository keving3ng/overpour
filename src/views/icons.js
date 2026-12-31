const PATHS = {
  back: '<path d="M19 12H5M11 5.5 4.5 12l6.5 6.5" />',
  close: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />',
  share: '<path d="M12 15V3.5M7.5 7.5 12 3.5l4.5 4M5 12.5V20h14v-7.5" />',
  star: '<path d="m12 3.6 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9z" />',
  starred: '<path fill="currentColor" d="m12 3.6 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9z" />',
  sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" /><path class="sound-on" d="M15.5 9.5a4 4 0 0 1 0 5M18 7a7.5 7.5 0 0 1 0 10" />' +
    '<path class="sound-off" d="M15.5 9.5l5 5M20.5 9.5l-5 5" />',
};

/** @param {{ id: string, icon: keyof typeof PATHS, label: string, state?: string }} button @returns {string} */
export function iconButton({ id, icon, label, state = '' }) {
  return `<button class="icon-button" id="${id}" type="button" aria-label="${label}"${state ? ` ${state}` : ''}>` +
    `<svg viewBox="0 0 24 24" aria-hidden="true">${PATHS[icon]}</svg></button>`;
}
