/* oxlint-disable next/no-img-element */
import Headline from './headline';
import Stage from './stage';
import TypeStart from './type-start';
import type { Locale } from '@/lib/languages';
import { homePath } from '@/lib/paths';

// Images on which white text reads best.
const dark = ['interactive', 'modelling', 'cad', 'printing', 'big', 'light'];
type Props = { locale: Locale; parent: [name: string, anchor: string]; name: string; title: string; image: string; alt: string; cta: string; href: string };

/**
 * Full-screen opening of a service or sector page, with the headline beside the object, or above it on a phone. The words scroll
 * away while the picture stays for a moment and answers to the scroll position.
 */
export default function PageHero({ locale, parent, name, title, image, alt, cta, href }: Props) {
  return <section className="page-hero" data-theme={dark.includes(image) ? 'dark' : 'light'}>
    <div className="room"><Stage image={image} crop="page" play="hero"><picture><source media="(max-aspect-ratio: 1/1)" srcSet={`/visuals/${image}-tall-1080.webp`} width={1080} height={1920} />
      <img src={`/visuals/${image}-page-1920.webp`} srcSet={`/visuals/${image}-page-1200.webp 1200w, /visuals/${image}-page-1920.webp 1920w, /visuals/${image}-page-2880.webp 2880w`} sizes="max(100vw, 178vh)" width={1920} height={1080} alt={alt} fetchPriority="high" /></picture></Stage></div>
    <nav className="crumbs" aria-label="Breadcrumb"><a href={homePath(locale)}>Make It Big</a><a href={homePath(locale) + parent[1]}>{parent[0]}</a></nav>
    <div className="page-copy"><h1><small>{name}</small> <Headline text={title} /></h1><TypeStart /><a className="button" href={href}>{cta}</a></div>
  </section>;
}
