import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import { copyOf, headerCopy } from '@/lib/copy';
import type { Locale } from '@/lib/languages';
import { homePath, homePaths } from '@/lib/paths';
export default function NotFoundPage({ locale }: { locale: Locale }) {
  const [title, back] = copyOf(locale).site.notFound;
  return <><SiteHeader locale={locale} paths={homePaths} t={headerCopy(locale)} /><main id="content" className="inner not-found"><h1>{title}</h1><a className="button" href={homePath(locale)}>{back}</a></main><SiteFooter locale={locale} paths={homePaths} /></>;
}
