// Optional beeps at each new pour step and when the brew completes, for phones that cannot vibrate (iOS). Off unless the user turns it on.
import { soundCuesEnabled } from '../settings-store.js';

/** @typedef {'step' | 'complete'} Cue */

const BEEP_HZ = 880;
const BEEP_SECONDS = 0.18;
const BEEP_GAP_SECONDS = 0.1;
const BEEP_GAIN = 0.2;
/** Beeps to play for each cue. @type {Record<Cue | 'confirm', number>} */
const BEEP_COUNT = { confirm: 1, step: 1, complete: 2 };

/** @type {AudioContext | null} */
let context = null;

/** @returns {AudioContext | null} The shared audio context, or null when the browser has no Web Audio. */
function audioContext() {
  if (context) return context;
  const AudioContextClass = globalThis.AudioContext ?? /** @type {{ webkitAudioContext?: typeof AudioContext }} */ (globalThis).webkitAudioContext;
  if (!AudioContextClass) return null;
  context = new AudioContextClass();
  return context;
}

/** Call from a tap (Start, Resume, or the sound switch): iOS only lets audio start after a user gesture. */
export function unlockAudio() {
  const unlocked = audioContext();
  if (unlocked && unlocked.state === 'suspended') unlocked.resume().catch(error => console.warn('Could not start audio', error));
}

/** Call from the Start and Resume taps: unlocks audio, but only when the user has sound cues on. */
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

/** @param {Cue | 'confirm'} kind */
function playBeeps(kind) {
  const audio = audioContext();
  if (!audio) return;
  for (let index = 0; index < BEEP_COUNT[kind]; index++) beepAt(audio, audio.currentTime + index * (BEEP_SECONDS + BEEP_GAP_SECONDS));
}

/** Plays the cue when sound cues are on. @param {Cue | null} cue */
export function playCue(cue) {
  if (cue === null || !soundCuesEnabled()) return;
  playBeeps(cue);
}

/** Plays a short beep so the user hears what turning sound cues on does. */
export function playConfirmation() {
  unlockAudio();
  playBeeps('confirm');
}
