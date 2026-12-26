// Checks every address in the sitemap against a running local server.
import assert from 'node:assert/strict';
const origin = process.env.ORIGIN || 'http://localhost:3000';
const get = async (path) => { const r = await fetch(origin + path); return { status: r.status, html: await r.text() }; };
const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`, 'i'))?.[1];
const xml = (await get('/sitemap.xml')).html;
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]));
assert.equal(urls.length, 42); assert.equal(new Set(urls.map(String)).size, 42);
const titles = new Set(), links = new Set(), assets = new Set();
for (const url of urls) {
  const { status, html } = await get(url.pathname), at = url.pathname;
  assert.equal(status, 200, at);
  const lang = at.startsWith('/nl') ? 'nl' : at.startsWith('/fr') ? 'fr' : 'en';
  assert.equal(html.match(/<html[^>]*lang="(\w+)"/)?.[1], lang, at);
  assert.equal([...html.matchAll(/<h1[\s>]/g)].length, 1, 'one h1 ' + at);
  const tags = [...html.matchAll(/<(?:link|meta)\b[^>]*>/g)].map((m) => m[0]);
  const canonical = tags.find((t) => attr(t, 'rel') === 'canonical');
  assert.equal(new URL(attr(canonical, 'href')).pathname, at, 'canonical ' + at);
  const alternates = Object.fromEntries(tags.filter((t) => attr(t, 'hreflang')).map((t) => [attr(t, 'hreflang').toLowerCase(), new URL(attr(t, 'href')).pathname]));
  assert.deepEqual(Object.keys(alternates).sort(), ['en', 'fr', 'nl', 'x-default'], at); assert.equal(alternates[lang], at);
  const title = html.match(/<title>([^<]+)</)[1]; assert.ok(!titles.has(title), 'duplicate title ' + title); titles.add(title);
  assert.ok(attr(tags.find((t) => attr(t, 'name') === 'description'), 'content').length > 60, 'description ' + at);
  assets.add(new URL(attr(tags.find((t) => attr(t, 'property') === 'og:image'), 'content')).pathname);
  for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(m[1]);
  for (const m of html.matchAll(/<a\b[^>]*href="(\/[^"#?]*)/g)) links.add(m[1]);
  for (const m of html.matchAll(/\/(?:visuals|assets)\/[\w/-]+\.webp/g)) assets.add(m[0]);
  for (const m of html.matchAll(/<img\b[^>]*>/g)) assert.ok(/alt="/.test(m[0]), 'alt ' + at);
}
// Loaded by the scenes on the homepage.
for (let i = 1; i <= 32; i++) for (const size of [640, 1100]) assets.add(`/visuals/face/${size}-${String(i).padStart(2, '0')}.webp`);
for (const k of ['white', 'black', 'shut']) for (const f of [`${k}-2000`, `${k}-3000`, `tall-${k}-1080`]) assets.add(`/visuals/eyes-${f}.webp`);
for (const path of [...links, ...assets]) assert.equal((await fetch(origin + path)).status, 200, path);
for (const path of ['/services/invalid', '/nl/diensten/invalid', '/fr/secteurs/invalid']) assert.equal((await fetch(origin + path)).status, 404, path);
assert.match((await get('/owner')).html, /noindex/);
console.log(`PASS ${urls.length} pages: language, canonical, alternates, unique titles, ${links.size} links and ${assets.size} images`);
