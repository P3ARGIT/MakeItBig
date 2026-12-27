/** Archivo, and so the growing headline, only covers the Latin alphabet. Any other script stands still. */
export const isLatin = (text: string) => !/(?!\p{Script=Latin})\p{L}/u.test(text);

/** The parts of a title such as "Sketch. Model. Build. Opening.", also in scripts with their own full stop and no spaces. */
export const sentences = (text: string) => { const parts = text.split(/(?<=[.!?…。！？।])\s*/u).filter(Boolean); return parts.length > 1 ? parts : text.split(' '); };

/** Scripts in which a long word would have to break in the middle. Chinese, Japanese and Thai break anywhere between words by themselves. */
export const hasWords = (text: string) => !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(text);

/** Length of the longest word in Latin letters: a character of Chinese, Japanese or Korean takes the room of almost two. */
export const widest = (words: string[]) => Math.max(...words.map((w) => Array.from(w.replace(/\p{M}/gu, '')).reduce((n, c) => n + (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}。！？ー]/u.test(c) ? 1.8 : 1), 0)));
