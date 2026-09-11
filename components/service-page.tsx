import { serviceContent, serviceSlugs, servicePath, quotePath, siteOrigin, address, type Locale } from '@/lib/services';
import { notFound } from 'next/navigation';

export default function ServicePage({ slug, locale }: { slug: string; locale: Locale }) {
  const index = serviceSlugs.indexOf(slug as typeof serviceSlugs[number]);
  if (index < 0) notFound();
  const item = serviceContent[locale][index];
  const nl = locale === 'nl';
  const sections = [[nl ? 'Geschikte projecten' : 'Suitable projects', item.projects], [nl ? 'Materiaalkeuze' : 'Material choices', item.materials], [nl ? 'Afmetingen & productie' : 'Dimensions & production', item.dimensions], [nl ? 'Afwerking' : 'Finishing', item.finishing], [nl ? 'Bestanden & voorbereiding' : 'Files & preparation', item.files]];
  return <main className="marketing-page" lang={locale}>
    <header className="marketing-nav"><a className="wordmark" href="/">MAKE IT BIG<sup>™</sup></a><a href={servicePath(nl ? 'en' : 'nl', slug)} lang={nl ? 'en' : 'nl'}>{nl ? 'English' : 'Nederlands'}</a><a className="dark-button" href={quotePath(locale, slug)}>{nl ? 'Vraag een offerte' : 'Request a quote'} ↗</a></header>
    <div className="marketing-hero"><p className="eyebrow">{item.name} / Ranst · Antwerpen</p><h1>{item.title}</h1><p>{item.intro}</p><a className="dark-button" href={quotePath(locale, slug)}>{nl ? 'Bespreek je project' : 'Request a project quote'} ↗</a></div>
    <div className="service-detail-grid">{sections.map(([title, copy], i) => <section key={title}><span className="eyebrow">0{i + 1}</span><h2>{title}</h2><p>{copy}</p></section>)}<section><span className="eyebrow">06</span><h2>{nl ? 'Studio & projectlocatie' : 'Studio & project location'}</h2><p>{address}. {nl ? 'Vermeld waar je project komt. Transport, plaatsing en bezoek aan de studio spreken we vooraf af.' : 'Tell us where your project will be used. Delivery, installation and studio visits are agreed in advance.'}</p></section></div>
    <section className="marketing-next"><p className="eyebrow">{nl ? 'Van idee naar voorstel' : 'From idea to proposal'}</p><h2>{nl ? 'Laten we de volgende stap bepalen.' : 'Let’s work out the next step.'}</h2><p>{nl ? 'Deel je idee, deadline en contactgegevens. Dries beoordeelt de haalbaarheid en bespreekt wat nodig is voor een offerte.' : 'Share your idea, deadline and contact details. Dries reviews feasibility and discusses what is needed for a quote.'}</p><a className="dark-button" href={quotePath(locale, slug)}>{nl ? 'Vraag een projectofferte' : 'Request a project quote'} ↗</a></section>
    <footer className="marketing-footer"><p>{address}</p><nav aria-label={nl ? 'Andere diensten' : 'Other services'}>{serviceSlugs.map((s, i) => <a key={s} href={servicePath(locale, s)}>{serviceContent[locale][i].name}</a>)}</nav><a href="https://wa.me/32472276809">WhatsApp · Dries</a><a href="/#privacy">Privacy</a></footer>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Service', name: item.name, description: item.intro, url: siteOrigin + servicePath(locale, slug), provider: { '@type': 'LocalBusiness', name: 'MAKE IT BIG', telephone: '+32472276809', address: { '@type': 'PostalAddress', streetAddress: 'Ter Stratenweg 29', postalCode: '2520', addressLocality: 'Ranst', addressCountry: 'BE' } } }).replace(/</g, '\\u003c') }} />
  </main>;
}
