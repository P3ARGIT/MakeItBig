/**
 * Headlines arrive in the narrowest cut of Archivo and grow to full width, like the sculptures. One CSS
 * number drives it: --big, 0 for narrow, 1 for the normal headline. Each word keeps the room of its final
 * size. This works out how far a word must shift (--dx) so that its line reads as one piece while narrow.
 */
export const gather = (el: HTMLElement) => {
  const words = [...el.children] as HTMLElement[], narrow = .63, lines: HTMLElement[][] = [];
  for (const w of words) { const line = lines.at(-1); if (line && Math.abs(line[0].offsetTop - w.offsetTop) < 4) line.push(w); else lines.push([w]); }
  const centred = getComputedStyle(el).textAlign === 'center';
  lines.forEach((line, i) => {
    const sizes = line.map((w) => w.offsetWidth * narrow / (narrow + (1 - narrow) * (Number(getComputedStyle(w).getPropertyValue('--full')) || 1)));
    const gaps = line.map((w, k) => k ? (w.offsetLeft - line[k - 1].offsetLeft - line[k - 1].offsetWidth) * .85 : 0);
    const start = line[0].offsetLeft, end = line[line.length - 1].offsetLeft + line[line.length - 1].offsetWidth;
    let x = centred ? (start + end - sizes.reduce((a, b) => a + b) - gaps.reduce((a, b) => a + b)) / 2 : start;
    line.forEach((w, k) => { x += gaps[k]; w.style.setProperty('--dx', (x - w.offsetLeft).toFixed(1) + 'px'); w.style.setProperty('--line', String(i)); x += sizes[k]; });
  });
};

/** Runs inline, right after the title in the page, so that its first paint is already the narrow one. */
export const growOnLoad = (el: HTMLElement | null | undefined, measure: (el: HTMLElement) => void) => {
  if (!el) return;
  const font = '640 1em ' + getComputedStyle(el).fontFamily.split(',')[0], text = el.textContent || 'M', asked = performance.now(), go = () => { measure(el); el.classList.add('load'); };
  if (document.fonts.check(font, text)) go();
  // The fallback font has no widths. If Archivo is slow, the title stays as it is.
  else document.fonts.load(font, text).then(() => { if (performance.now() - asked < 1500) go(); }, () => {});
};
