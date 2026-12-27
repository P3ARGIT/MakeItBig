/**
 * Every language of the site: the only list there is, small enough for the browser. The text itself lives elsewhere (lib/copy.ts).
 * `tag` sets dates and og:locale. `flag` is a country code. `reviewed: false` marks a machine translation: visitors can use it,
 * search engines may not list it. Once a native speaker has read a language, true puts it in the sitemap, hreflang and Google.
 */
export const languages = [
  { code: 'en', name: 'English', tag: 'en-GB', flag: 'gb', dir: 'ltr', reviewed: true },
  { code: 'nl', name: 'Nederlands', tag: 'nl-BE', flag: 'nl', dir: 'ltr', reviewed: true },
  { code: 'fr', name: 'Français', tag: 'fr-BE', flag: 'fr', dir: 'ltr', reviewed: true },
  { code: 'de', name: 'Deutsch', tag: 'de-DE', flag: 'de', dir: 'ltr', reviewed: false },
  { code: 'es', name: 'Español', tag: 'es-ES', flag: 'es', dir: 'ltr', reviewed: false },
  { code: 'pt', name: 'Português', tag: 'pt-PT', flag: 'pt', dir: 'ltr', reviewed: false },
  { code: 'it', name: 'Italiano', tag: 'it-IT', flag: 'it', dir: 'ltr', reviewed: false },
  { code: 'zh-Hans', name: '简体中文', tag: 'zh-Hans-CN', flag: 'cn', dir: 'ltr', reviewed: false },
  { code: 'zh-Hant', name: '繁體中文', tag: 'zh-Hant-HK', flag: 'hk', dir: 'ltr', reviewed: false },
  { code: 'ja', name: '日本語', tag: 'ja-JP', flag: 'jp', dir: 'ltr', reviewed: false },
  { code: 'ko', name: '한국어', tag: 'ko-KR', flag: 'kr', dir: 'ltr', reviewed: false },
  { code: 'ar', name: 'العربية', tag: 'ar-AE', flag: 'ae', dir: 'rtl', reviewed: false },
  { code: 'tr', name: 'Türkçe', tag: 'tr-TR', flag: 'tr', dir: 'ltr', reviewed: false },
  { code: 'ru', name: 'Русский', tag: 'ru-RU', flag: 'ru', dir: 'ltr', reviewed: false },
  { code: 'pl', name: 'Polski', tag: 'pl-PL', flag: 'pl', dir: 'ltr', reviewed: false },
  { code: 'sv', name: 'Svenska', tag: 'sv-SE', flag: 'se', dir: 'ltr', reviewed: false },
  { code: 'da', name: 'Dansk', tag: 'da-DK', flag: 'dk', dir: 'ltr', reviewed: false },
  { code: 'nb', name: 'Norsk', tag: 'nb-NO', flag: 'no', dir: 'ltr', reviewed: false },
  { code: 'fi', name: 'Suomi', tag: 'fi-FI', flag: 'fi', dir: 'ltr', reviewed: false },
  { code: 'cs', name: 'Čeština', tag: 'cs-CZ', flag: 'cz', dir: 'ltr', reviewed: false },
  { code: 'el', name: 'Ελληνικά', tag: 'el-GR', flag: 'gr', dir: 'ltr', reviewed: false },
  { code: 'hu', name: 'Magyar', tag: 'hu-HU', flag: 'hu', dir: 'ltr', reviewed: false },
  { code: 'ro', name: 'Română', tag: 'ro-RO', flag: 'ro', dir: 'ltr', reviewed: false },
  { code: 'uk', name: 'Українська', tag: 'uk-UA', flag: 'ua', dir: 'ltr', reviewed: false },
  { code: 'he', name: 'עברית', tag: 'he-IL', flag: 'il', dir: 'rtl', reviewed: false },
  { code: 'hi', name: 'हिन्दी', tag: 'hi-IN', flag: 'in', dir: 'ltr', reviewed: false },
  { code: 'id', name: 'Bahasa Indonesia', tag: 'id-ID', flag: 'id', dir: 'ltr', reviewed: false },
  { code: 'vi', name: 'Tiếng Việt', tag: 'vi-VN', flag: 'vn', dir: 'ltr', reviewed: false },
  { code: 'th', name: 'ไทย', tag: 'th-TH', flag: 'th', dir: 'ltr', reviewed: false },
  { code: 'ms', name: 'Bahasa Melayu', tag: 'ms-MY', flag: 'my', dir: 'ltr', reviewed: false },
] as const;

export type Locale = (typeof languages)[number]['code'];
/** Written by hand, with their own words in the address and the long version of the service and sector pages. */
export const sourceLocales = ['nl', 'fr', 'en'] as const;
export type SourceLocale = (typeof sourceLocales)[number];
export type WorldLocale = Exclude<Locale, SourceLocale>;

export const language = (code: Locale) => languages.find((l) => l.code === code)!;
export const isSource = (code: string): code is SourceLocale => (sourceLocales as readonly string[]).includes(code);

/** The language of the site that fits a browser language such as zh-TW, no or pt-BR. */
export const matchLanguage = (tag: string): Locale | undefined => {
  const [base] = tag.toLowerCase().split('-');
  const code = base === 'zh' ? (/hant|tw|hk|mo/i.test(tag) ? 'zh-Hant' : 'zh-Hans') : ({ no: 'nb', nn: 'nb', iw: 'he', in: 'id' }[base] ?? base);
  return languages.find((l) => l.code === code)?.code;
};
