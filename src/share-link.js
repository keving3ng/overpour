/** @typedef {'shared' | 'copied' | 'not-copied'} ShareOutcome */

/**
 * @typedef {object} ShareChannels
 * @property {((data: ShareData) => Promise<void>) | undefined} share
 * @property {(text: string) => Promise<void>} copy
 */

const SHARE_SHEET_HANDLED_ERRORS = new Set(['AbortError', 'InvalidStateError']);

/**
 * @param {(data: ShareData) => Promise<void>} share
 * @param {ShareData} data
 * @returns {Promise<boolean>}
 */
async function openShareSheet(share, data) {
  try {
    await share(data);
    return true;
  } catch (error) {
    if (error instanceof DOMException && SHARE_SHEET_HANDLED_ERRORS.has(error.name)) return true;
    console.warn('Share sheet failed; copying the link instead', error);
    return false;
  }
}

/**
 * @param {ShareData & { url: string }} data
 * @param {ShareChannels} channels
 * @returns {Promise<ShareOutcome>}
 */
export async function shareOrCopyLink(data, channels) {
  if (channels.share && await openShareSheet(channels.share, data)) return 'shared';
  try {
    await channels.copy(data.url);
    return 'copied';
  } catch (error) {
    console.warn('Could not copy the recipe link', error);
    return 'not-copied';
  }
}
