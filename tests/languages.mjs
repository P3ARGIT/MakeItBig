// Compares every translated language, lib/i18n/<code>.json, with the English text. Needs no server.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const load = (name) => import(new URL(`../lib/${name}.ts`, import.meta.url));
const { languages, isSource } = await load('languages');
const { siteCopy } = await load('site-copy'), { quoteCopy } = await load('quote-copy'), { assistantCopy } = await load('assistant-copy');
const source = readFileSync(new URL('../lib/services.ts', import.meta.url), 'utf8').replace(/^export \* from.*$/m, '').replace(/^import .*$/gm, '');
const { services, sectors } = await import('data:text/javascript,' + encodeURIComponent((await import('node:module')).stripTypeScriptTypes(source)));
const pick = (from, keys) => Object.fromEntries(keys.map((k) => [k, from[k]]));

/** The shape of a language file, filled with the English text. */
export const english = {
  site: siteCopy.en, quote: quoteCopy.en, assistant: assistantCopy.en,
  services: Object.fromEntries(Object.entries(services).map(([slug, s]) => [slug, { ...pick(s.en, ['name', 'line', 'seo', 'title', 'intro']), alt: s.alt.en }])),
  sectors: Object.fromEntries(Object.entries(sectors).map(([slug, s]) => [slug, { ...pick(s.en, ['name', 'line', 'seo', 'title', 'intro']), alt: s.alt.en }])),
};
export const translated = languages.filter((l) => !isSource(l.code));
export const readLanguage = (code) => { const file = new URL(`../lib/i18n/${code}.json`, import.meta.url); return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null; };

/** Every text with its address, such as site.faq.0.1. */
export const leaves = (value, at = '') => (typeof value === 'object' && value ? Object.entries(value).flatMap(([k, v]) => leaves(v, at ? `${at}.${k}` : k)) : [[at, value]]);

const expected = new Map(leaves(english));
/** What is wrong with one language file; an empty list when it is complete. */
export const problems = (copy) => {
  const found = new Map(leaves(copy));
  return [
    ...[...expected.keys()].filter((k) => !found.has(k)).map((k) => 'missing ' + k),
    ...[...found.keys()].filter((k) => !expected.has(k)).map((k) => 'extra ' + k),
    // The form puts the labels of the briefing list back in English line by line.
    ...(copy.quote.briefingList?.split('\n').length === english.quote.briefingList.split('\n').length ? [] : ['quote.briefingList has another number of lines']),
    ...[...found].filter(([k, v]) => expected.has(k) && (typeof v !== 'string' || !v.trim())).map(([k]) => 'empty ' + k),
  ];
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const absent = translated.filter((l) => !readLanguage(l.code)).map((l) => l.code);
  const wrong = translated.flatMap((l) => { const copy = readLanguage(l.code); return copy ? problems(copy).map((p) => `${l.code}: ${p}`) : []; });
  if (absent.length) console.log('No file yet: ' + absent.join(' '));
  assert.deepEqual(wrong, []);
  console.log(`PASS ${translated.length - absent.length} translated languages have exactly the texts of English`);
}
