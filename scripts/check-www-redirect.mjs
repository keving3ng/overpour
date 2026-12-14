// POUR-51/POUR-48: checks that an old origin answers with a 301 to the same path and query on https://overpour.cafe.
// Usage: node scripts/check-www-redirect.mjs [origin] (default www.overpour.cafe; homelab:smoke passes overpour.keglab.dev). Exit 1 on any mismatch.
const MOVED_PERMANENTLY = 301;
const origin = process.argv[2] ?? 'https://www.overpour.cafe';
const cases = ['/', '/r/v60-30-500?x=1', '/version.json'];
let failed = false;
for (const path of cases) {
  const response = await fetch(`${origin}${path}`, { redirect: 'manual' });
  const location = response.headers.get('location');
  const expected = `https://overpour.cafe${path}`;
  const ok = response.status === MOVED_PERMANENTLY && location === expected;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${origin}${path} -> ${response.status} ${location ?? '(no location)'}`);
  if (!ok) failed = true;
}
if (failed) process.exit(1);
