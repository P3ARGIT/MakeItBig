import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import { homePath, type Locale } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';
const paths = { nl: homePath('nl'), fr: homePath('fr'), en: homePath('en') };
export default function NotFoundPage({ locale }: { locale: Locale }) {
  const [title, back] = siteCopy[locale].notFound;
  return <><SiteHeader locale={locale} paths={paths} /><main id="content" className="inner not-found"><h1>{title}</h1><a className="button" href={paths[locale]}>{back}</a></main><SiteFooter locale={locale} paths={paths} /></>;
}
