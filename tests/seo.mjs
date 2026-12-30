// Checks every address in the sitemap against a running local server.
import assert from 'node:assert/strict';
import { languages } from '../lib/languages.ts';
import { english, leaves, readLanguage, translated } from './languages.mjs';
const origin = process.env.ORIGIN || 'http://localhost:3000';
const get = async (path) => { const r = await fetch(origin + path); return { status: r.status, html: await r.text() }; };
const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`, 'i'))?.[1];
const xml = (await get('/sitemap.xml')).html;
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]));
const listed = languages.filter((l) => l.reviewed), count = (2 + Object.keys({ ...english.services, ...english.sectors }).length) * listed.length;
assert.equal(urls.length, count); assert.equal(new Set(urls.map(String)).size, count);
for (const url of ['/sectors/marketing-agencies', '/nl/sectoren/marketingbureaus', '/fr/secteurs/agences-de-communication']) assert.ok(urls.some((u) => u.pathname === url), url);
// A date set by hand on every page, and never one in the future; a picture on every page but the form.
const dates = [...xml.matchAll(/<lastmod>([^<]+)</g)].map((m) => Date.parse(m[1]));
assert.equal(dates.length, count); assert.ok(dates.every((d) => d <= Date.now()), 'lastmod');
const pictures = [...xml.matchAll(/<image:loc>([^<]+)</g)].map((m) => new URL(m[1]).pathname); assert.equal(pictures.length, count - listed.length);
const plain = (html) => html.replace(/\\u003c/g, '<').replace(/\\n/g, '\n').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\u2060/g, '');
const near = { nl: 'bij Antwerpen', fr: 'près d’Anvers', en: 'near Antwerp' };
const descriptions = new Set(), titles = new Set(), links = new Set(), assets = new Set(pictures);
for (const url of urls) {
  const { status, html } = await get(url.pathname), at = url.pathname;
  assert.equal(status, 200, at);
  const lang = listed.find((l) => at.split('/')[1] === l.code.toLowerCase())?.code ?? 'en';
  assert.equal(attr(html.match(/<html[^>]*>/)[0], 'lang'), lang, at);
  assert.doesNotMatch(html, /<meta name="robots"/, 'findable ' + at);
  assert.equal([...html.matchAll(/<h1[\s>]/g)].length, 1, 'one h1 ' + at);
  const tags = [...html.matchAll(/<(?:link|meta)\b[^>]*>/g)].map((m) => m[0]);
  const canonical = tags.find((t) => attr(t, 'rel') === 'canonical');
  assert.equal(new URL(attr(canonical, 'href')).pathname, at, 'canonical ' + at);
  const alternates = Object.fromEntries(tags.filter((t) => attr(t, 'hreflang')).map((t) => [attr(t, 'hreflang').toLowerCase(), new URL(attr(t, 'href')).pathname]));
  assert.deepEqual(Object.keys(alternates).sort(), [...listed.map((l) => l.code.toLowerCase()), 'x-default'].sort(), at); assert.equal(alternates[lang.toLowerCase()], at);
  for (const needed of ['<title>', 'name="description"', 'rel="canonical"', 'hrefLang=']) { const i = html.toLowerCase().indexOf(needed.toLowerCase()); assert.ok(i > 0 && i < html.indexOf('</head>'), `${needed} in the head of ${at}`); }
  const title = plain(html.match(/<title>([^<]+)</)[1]); assert.ok(title.length <= 60, `title of ${title.length}: ${title}`); assert.ok(!titles.has(title), 'duplicate title ' + title); titles.add(title);
  const description = plain(attr(tags.find((t) => attr(t, 'name') === 'description'), 'content')); assert.ok(description.length > 60 && description.length <= 155, `description of ${description.length} ${at}`);
  assert.ok(!descriptions.has(description), 'duplicate description ' + at); descriptions.add(description);
  assert.equal(plain(attr(tags.find((t) => attr(t, 'property') === 'og:description'), 'content')), description, 'share preview ' + at);
  // Where the studio is must be readable, not only in the data.
  if (!/quote|offerte|devis/.test(at)) assert.ok(html.replace(/<script.*?<\/script>/gs, '').includes(near[lang]), 'place ' + at);
  assets.add(new URL(attr(tags.find((t) => attr(t, 'property') === 'og:image'), 'content')).pathname);
  const nodes = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])['@graph']);
  const kinds = nodes.map((n) => n['@type']).sort();
  const wanted = [['BreadcrumbList', 'Service'], ['BreadcrumbList'], []][/services|diensten/.test(at) ? 0 : /sect/.test(at) ? 1 : 2];
  assert.deepEqual(kinds, /^\/(nl|fr)?$/.test(at) ? ['LocalBusiness', 'WebSite'] : wanted, 'structured data ' + at);
  // What the data says about the page must also stand on it.
  for (const n of nodes) if (n['@type'] === 'Service') assert.ok(plain(html).includes(n.name) && plain(html).split(n.description).length > 2, 'service data ' + at);
  for (const m of html.matchAll(/<a\b[^>]*href="(\/[^"#?]*)/g)) links.add(m[1]);
  for (const m of html.matchAll(/\/(?:visuals|assets)\/[\w/-]+\.webp/g)) assets.add(m[0]);
  for (const m of html.matchAll(/<img\b[^>]*>/g)) assert.ok(/alt="/.test(m[0]), 'alt ' + at);
}
for (const l of languages) assets.add(`/flags/${l.flag}.svg`);
// Loaded by the scenes on the homepage.
for (let i = 1; i <= 32; i++) for (const size of [640, 1100, 1650]) assets.add(`/visuals/face/${size}-${String(i).padStart(2, '0')}.webp`);
for (const k of ['white', 'black', 'shut']) for (const f of [`${k}-3000`, `tall-${k}-1080`]) assets.add(`/visuals/eyes-${f}.webp`);
for (const path of [...links, ...assets]) assert.equal((await fetch(origin + path)).status, 200, path);
for (const path of ['/services/invalid', '/nl/diensten/invalid', '/fr/secteurs/invalid']) assert.equal((await fetch(origin + path)).status, 404, path);
assert.match((await get('/owner')).html, /noindex/); assert.doesNotMatch((await get('/robots.txt')).html, /owner/);

// The translated languages: right language and direction, no English left, and kept from search engines until reviewed.
// Place names can be the same in two languages.
const sentences = leaves(english).filter(([key, text]) => text.length > 25 && !['site.address', 'quote.locationExample'].includes(key)).map(([, text]) => text);
let visited = 0;
for (const { code, dir, reviewed } of translated) {
  const base = '/' + code.toLowerCase(), copy = readLanguage(code);
  if (!copy) { console.log(`SKIP ${code}: no lib/i18n/${code}.json yet`); assert.equal((await get(base)).status, 404, base); continue; }
  for (const path of [base, base + '/services/retail-installations', base + '/sectors/marketing-agencies', base + '/quote']) {
    const { status, html } = await get(path), tag = html.match(/<html[^>]*>/)[0], text = plain(html);
    assert.equal(status, 200, path); assert.equal(attr(tag, 'lang'), code, path); assert.equal(attr(tag, 'dir'), dir, path);
    assert.equal([...html.matchAll(/<h1[\s>]/g)].length, 1, 'one h1 ' + path);
    if (!reviewed) { assert.match(html, /<meta name="robots" content="noindex, follow"/, path); assert.doesNotMatch(html, /hreflang="x-default"/i, path); }
    assert.equal(new URL(html.match(/<link rel="canonical" href="([^"]+)"/)[1]).pathname, path);
    assert.deepEqual(sentences.filter((s) => text.includes(s)), [], 'English on ' + path);
    visited++;
  }
  assert.equal((await get(base + '/services/invalid')).status, 404, base);
}
for (const path of ['/xx', '/DE', '/nl/sectoren/marketing-agencies', '/nl/quote', '/nl/services/3d-printing', '/xx/services/3d-printing', '/nl/diensten/retail-installations', '/fr/services/3d-printing', '/services/interactive-sculptures', '/de/services/interactive-sculptures', '/nl/sectoren/creative']) assert.equal((await get(path)).status, 404, path);
// English has no code of its own; a wrong address answers in the language it was in.
for (const [path, to] of [['/en', '/'], ['/en/services/3d-printing', '/services/3d-printing']]) { const r = await fetch(origin + path, { redirect: 'manual' }); assert.equal(r.status, 308, path); assert.equal(new URL(r.headers.get('location'), origin).pathname, to); }
for (const [path, text] of [['/nl/bestaat/niet', 'Deze pagina bestaat niet.'], ['/fr/x', 'Cette page n’existe pas.'], ['/ja/x', readLanguage('ja').site.notFound[0]]]) { const { status, html } = await get(path); assert.equal(status, 404, path); assert.ok(html.includes(text), path); }
console.log(`PASS ${urls.length} pages: language, canonical, alternates, unique titles, ${links.size} links and ${assets.size} images`);
console.log(`PASS ${visited} translated pages: language, direction, one title, no English, noindex`);
