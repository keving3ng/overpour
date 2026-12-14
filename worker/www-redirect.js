// The overpour-www Worker (POUR-51): answers every request to www.overpour.cafe with a 301 to the same path and query on https://overpour.cafe.
// Deployed by the CI `deploy` job with `wrangler deploy --config wrangler.www.jsonc`; it has no assets, so it sees every path.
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
