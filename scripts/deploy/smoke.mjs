// Looks at the most important pages of a running site: node scripts/deploy/smoke.mjs https://address
// With VERSION set, it first waits until that version answers.
import assert from 'node:assert/strict';

const origin = process.argv[2]?.replace(/\/$/, ''), { VERSION, WAIT = '300' } = process.env;
assert.ok(origin, 'Give the address of the site');
const get = async (path) => { const r = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(20000) }); return { status: r.status, type: r.headers.get('content-type') ?? '', text: await r.text() }; };

// A new address needs a few minutes for its name and certificate.
for (const end = Date.now() + WAIT * 1000; ; await new Promise((done) => setTimeout(done, 5000))) {
  const seen = await get(VERSION ? '/version.txt' : '/').catch((e) => ({ status: e.cause?.code ?? e.message }));
  if (seen.status === 200 && (!VERSION || seen.text.trim() === VERSION)) break;
  assert.ok(Date.now() < end, `${origin} does not answer with this version (${seen.status})`);
}

const wrong = [];
const check = async (path, test) => { try { await test(await get(path)); console.log('ok   ' + path); } catch (e) { wrong.push(path); console.log(`FAIL ${path}: ${e.message}`); } };
const page = (path, lang) => check(path, async ({ status, text }) => {
  assert.equal(status, 200);
  assert.match(text, new RegExp(`<html[^>]*lang="${lang}"`));
  const canonical = text.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  assert.equal(canonical && new URL(canonical).href, new URL(path, origin).href, 'canonical address');
  const script = text.match(/\/_next\/static\/[^"'\\ ]+\.js/)?.[0];
  assert.ok(script, 'has a script'); assert.equal((await get(script)).status, 200, script);
});
await page('/', 'en');
await page('/nl', 'nl');
await page('/fr', 'fr');
await page('/nl/diensten/3d-printing', 'nl');
await page('/quote', 'en');
await check('/og/eyes.jpg', ({ status, type }) => { assert.equal(status, 200); assert.match(type, /^image\//); });
await check('/robots.txt', ({ status, text }) => { assert.equal(status, 200); assert.ok(text.includes(origin + '/sitemap.xml'), 'names the sitemap'); });
await check('/nl/bestaat-niet', ({ status }) => assert.equal(status, 404));
await check('/api/status', ({ status, text }) => { assert.equal(status, 200); assert.equal(JSON.parse(text).simulator, false); });
// Counts the visit in the database before it asks for the key: 401 means that the database works, 500 that it does not.
await check('/api/owner', ({ status }) => assert.equal(status, 401));
if (wrong.length) { console.log(`::error::${wrong.length} of the checks on ${origin} failed: ${wrong.join(' ')}`); process.exit(1); }
console.log('PASS ' + origin);
