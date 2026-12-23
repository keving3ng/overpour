import { appState } from '../app-state.js';
import { soundCuesEnabled } from '../settings-store.js';

/** @typedef {'step' | 'complete'} Cue */

const BEEP_HZ = 880;
const BEEP_SECONDS = 0.18;
const BEEP_GAP_SECONDS = 0.1;
const BEEP_GAIN = 0.2;
/** @type {Record<Cue | 'confirm', number>} */
const BEEP_COUNT = { confirm: 1, step: 1, complete: 2 };

/** @type {AudioContext | null} */
let context = null;

/** @returns {AudioContext | null} */
function audioContext() {
  if (context) return context;
  const AudioContextClass = globalThis.AudioContext ?? /** @type {{ webkitAudioContext?: typeof AudioContext }} */ (globalThis).webkitAudioContext;
  if (!AudioContextClass) return null;
  context = new AudioContextClass();
  return context;
}

export function unlockAudio() {
  const unlocked = audioContext();
  if (unlocked && unlocked.state !== 'running') unlocked.resume().catch(error => console.warn('Could not start audio', error));
}

export function prepareAudio() {
  if (soundCuesEnabled()) unlockAudio();
}

/** @param {AudioContext} audio @param {number} startAt */
function beepAt(audio, startAt) {
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  oscillator.frequency.value = BEEP_HZ;
  volume.gain.value = BEEP_GAIN;
  oscillator.connect(volume).connect(audio.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + BEEP_SECONDS);
}

/** @param {AudioContext} audio @param {Cue | 'confirm'} kind */
function scheduleBeeps(audio, kind) {
  for (let index = 0; index < BEEP_COUNT[kind]; index++) beepAt(audio, audio.currentTime + index * (BEEP_SECONDS + BEEP_GAP_SECONDS));
}

/** @param {Cue | 'confirm'} kind */
function playBeeps(kind) {
  const audio = audioContext();
  if (!audio) return;
  appState.beepRequests += 1;
  const request = appState.beepRequests;
  if (audio.state === 'running') {
    scheduleBeeps(audio, kind);
    return;
  }
  audio.resume()
    .then(() => {
      if (request === appState.beepRequests && audio.state === 'running') scheduleBeeps(audio, kind);
    })
    .catch(error => console.warn('Could not start audio', error));
}

/** @param {Cue | null} cue */
export function playCue(cue) {
  if (cue === null || !soundCuesEnabled()) return;
  unlockAudio();
  playBeeps(cue);
}

export function playConfirmation() {
  unlockAudio();
  playBeeps('confirm');
}
