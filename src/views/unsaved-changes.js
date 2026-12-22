const DISCARD_QUESTION = 'Leave without saving? Your changes to this recipe will be lost.';

/** @type {() => boolean} */
let hasChanges = () => false;

/** @param {HTMLFormElement} form @returns {string} */
function formContents(form) {
  return JSON.stringify([...new FormData(form).entries()]);
}

/** @param {HTMLFormElement} form */
export function watchForUnsavedChanges(form) {
  const original = formContents(form);
  hasChanges = () => form.isConnected && formContents(form) !== original;
}

/** @returns {boolean} */
export function mayLeaveEditor() {
  return !hasChanges() || window.confirm(DISCARD_QUESTION);
}

export function warnBeforeClosingWithChanges() {
  window.addEventListener('beforeunload', event => {
    if (hasChanges()) event.preventDefault();
  });
}
