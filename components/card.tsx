/* oxlint-disable next/no-img-element */
import Headline from './headline';
import { servicePath, services, type Locale, type ServiceSlug } from '@/lib/services';

/** Image with its name below; the whole card is the link. */
export default function Card({ href, name, line, image, alt, as: Heading = 'h2' }: { href: string; name: string; line: string; image: string; alt: string; as?: 'h2' | 'h3' }) {
  return <article className="card">
    <div className="card-image"><img src={`/visuals/${image}-card-1200.webp`} srcSet={`/visuals/${image}-card-640.webp 640w, /visuals/${image}-card-1200.webp 1200w`} sizes="(max-width: 760px) 82vw, 50vw" width={1200} height={1500} alt={alt} loading="lazy" decoding="async" /></div>
    <Heading><a href={href}><Headline text={name} seen /></a></Heading><p>{line}</p>
  </article>;
}
export function ServiceCard({ slug, locale, as }: { slug: ServiceSlug; locale: Locale; as?: 'h2' | 'h3' }) {
  const s = services[slug];
  return <Card href={servicePath(locale, slug)} name={s[locale].name} line={s[locale].line} image={s.image} alt={s.alt[locale]} as={as} />;
}
