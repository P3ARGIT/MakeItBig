// Compares every lib/i18n/<code>.json with en.reference.json. Usage: node scripts/i18n/check.mjs [code…]
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../../lib/i18n/', import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(name, dir), 'utf8'));
const codes = 'de es pt it zh-Hans zh-Hant ja ko ar tr ru pl sv da nb fi cs el hu ro uk he hi id vi th ms'.split(' ');
const source = read('en.reference.json');
const found = readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'en.reference.json').map((f) => f.slice(0, -5));
const wanted = process.argv.length > 2 ? process.argv.slice(2) : [...new Set([...codes, ...found])];
const size = (s) => [...s].length;
const wide = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const script = { 'zh-Hans': /\p{Script=Han}/u, 'zh-Hant': /\p{Script=Han}/u, ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, ko: /\p{Script=Hangul}/u, ar: /\p{Script=Arabic}/u, ru: /\p{Script=Cyrillic}/u, uk: /\p{Script=Cyrillic}/u, el: /\p{Script=Greek}/u, he: /\p{Script=Hebrew}/u, hi: /\p{Script=Devanagari}/u, th: /\p{Script=Thai}/u };
// Brand names, file formats and terms that may stay as they are in any language.
const same = new Set(['site.heroTitle', 'site.home', 'site.whatsapp', 'site.address', 'quote.locationExample']);

function compare(a, b, path, bad, leaves) {
  const kind = (v) => Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v;
  if (kind(a) !== kind(b)) return void bad.push(`${path}: ${kind(b)} instead of ${kind(a)}`);
  if (kind(a) === 'string') return void leaves.push([path, a, b]);
  const ka = Object.keys(a), kb = Object.keys(b);
  if (Array.isArray(a) && a.length !== b.length) bad.push(`${path}: ${b.length} items instead of ${a.length}`);
  for (const k of ka) if (!(k in b)) bad.push(`${path}.${k}: missing`);
  for (const k of kb) if (!(k in a)) bad.push(`${path}.${k}: unknown key`);
  if (ka.length === kb.length && ka.join('\n') !== kb.join('\n')) bad.push(`${path}: keys in a different order`);
  for (const k of ka) if (k in b) compare(a[k], b[k], path ? `${path}.${k}` : k, bad, leaves);
}

function check(code) {
  let copy;
  try { copy = read(`${code}.json`); } catch (e) { return [e.code === 'ENOENT' ? 'file missing' : e.message]; }
  const bad = [], leaves = [];
  compare(source, copy, '', bad, leaves);
  if (bad.length) return bad;
  const { site, services, sectors } = copy;
  if (site.heroTitle !== 'The future of marketing.') bad.push('site.heroTitle changed');
  if (!/^\S[^.。।]*[.。।] \S[^.。।]*[.。।]$/u.test(site.insideTitle)) bad.push(`site.insideTitle needs two sentences: ${site.insideTitle}`);
  const words = site.processTitle.split(' ');
  if (words.length !== 4 || words.some((w) => !/^[^.。।]+[.。।]$/u.test(w))) bad.push(`site.processTitle needs four words: ${site.processTitle}`);
  for (const w of words) if (size(w) - 1 > (wide.test(w) ? 5 : 12)) bad.push(`site.processTitle word too long: ${w}`);
  for (const [name, title] of [['site.contactTitle', site.contactTitle], ['site.service.next', site.service.next]]) {
    if (!/[?？؟;]$/u.test(title)) bad.push(`${name} is not a question: ${title}`);
    const n = title.split(/[ \u00a0]/).length;
    if (n < 2 || n > 6) bad.push(`${name} has ${n} words`);
  }
  if (!site.address.startsWith('Ter Stratenweg 29\n2520 Ranst')) bad.push('site.address changed');
  const titles = [['site.seoTitle', site.seoTitle], ['site.quotePage.seo', site.quotePage.seo]];
  // These get " | MAKE IT BIG" behind them in lib/seo.ts.
  for (const [group, items] of Object.entries({ services, sectors })) for (const [slug, item] of Object.entries(items)) titles.push([`${group}.${slug}.seo`, `${item.seo} | MAKE IT BIG`]);
  for (const [name, title] of titles) {
    if (size(title) > 60) bad.push(`${name} is ${size(title)} characters`);
    if (!title.endsWith(' | MAKE IT BIG')) bad.push(`${name} lacks the brand name`);
  }
  for (const [name, text] of [['site.seoDescription', site.seoDescription], ['site.quotePage.description', site.quotePage.description]]) if (size(text) > 160) bad.push(`${name} is ${size(text)} characters`);
  for (const [path, en, text] of leaves) {
    if (!text.trim() || text !== text.trim()) bad.push(`${path}: empty or loose space`);
    if (/[—―]/.test(text)) bad.push(`${path}: em dash`);
    if (/['"]/.test(text)) bad.push(`${path}: straight quotation mark`);
    if (/ {2}/.test(text)) bad.push(`${path}: double space`);
    if (same.has(path)) continue;
    if (text === en && en.split(' ').length > 2) bad.push(`${path}: still English`);
    if (script[code] && !script[code].test(text) && !/^Make It Big/.test(text) && size(text) > 14) bad.push(`${path}: not in this script`);
    for (const word of ['Dries', 'WhatsApp', 'MAKE IT BIG', 'JPG', 'PNG', 'PDF', 'STL', 'OBJ', '08:00', '23:00', 'XXL'])
      if (en.includes(word) && !text.includes(word)) bad.push(`${path}: ${word} is gone`);
    if (!/seo/.test(path)) for (const n of en.match(/\d+(?![\dD])/g) ?? []) if (!text.includes(n)) bad.push(`${path}: number ${n} is gone`);
  }
  return bad;
}

let failed = 0;
for (const code of wanted) {
  const bad = check(code);
  if (bad.length) failed++;
  console.log(bad.length ? `✗ ${code}: ${bad.join('; ')}` : `✓ ${code}`);
}
process.exitCode = failed ? 1 : 0;
