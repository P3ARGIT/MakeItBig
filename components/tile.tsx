/* oxlint-disable next/no-img-element */
import { ChevronRight } from 'lucide-react';
import { servicePath, services, type Locale, type ServiceSlug } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

const darkImages = ['retail', 'interactive', 'visualisation', 'big'];
type Props = { href: string; name: string; line: string; image: string; alt: string; more: string; wide?: boolean; as?: 'h2' | 'h3' };

/** An image with a headline in its empty upper part. The whole tile is the link. */
export default function Tile({ href, name, line, image, alt, more, wide = false, as: Heading = 'h2' }: Props) {
  const file = `/visuals/${image}`, tall = `${file}-tile-640.webp 640w, ${file}-tile-1200.webp 1200w`;
  return <article className={'tile' + (wide ? ' wide' : '') + (darkImages.includes(image) ? ' dark' : '')}>
    {wide ? <picture><source media="(max-width: 760px)" srcSet={tall} sizes="100vw" width={1200} height={1300} /><img src={`${file}-wide-2400.webp`} srcSet={`${file}-wide-1200.webp 1200w, ${file}-wide-2400.webp 2400w`} sizes="100vw" width={2400} height={1350} alt={alt} loading="lazy" decoding="async" /></picture>
      : <img src={`${file}-tile-1200.webp`} srcSet={tall} sizes="(max-width: 760px) 100vw, 50vw" width={1200} height={1300} alt={alt} loading="lazy" decoding="async" />}
    <div className="tile-copy"><Heading>{name}</Heading><p>{line}</p><a className="more" href={href} aria-label={`${more}: ${name}`}>{more}<ChevronRight aria-hidden="true" /></a></div>
  </article>;
}
export function ServiceTile({ slug, locale, wide, as }: { slug: ServiceSlug; locale: Locale; wide?: boolean; as?: 'h2' | 'h3' }) {
  const s = services[slug];
  return <Tile href={servicePath(locale, slug)} name={s[locale].name} line={s[locale].line} image={s.image} alt={s.alt[locale]} more={siteCopy[locale].more} wide={wide} as={as} />;
}
