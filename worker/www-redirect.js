export const CANONICAL_ORIGIN = 'https://overpour.cafe';
const MOVED_PERMANENTLY = 301;

/** @param {string} requestUrl @returns {string} */
export function canonicalUrl(requestUrl) {
  const { pathname, search } = new URL(requestUrl);
  return `${CANONICAL_ORIGIN}${pathname}${search}`;
}

export default {
  /** @param {Request} request */
  fetch(request) {
    return Response.redirect(canonicalUrl(request.url), MOVED_PERMANENTLY);
  },
};
