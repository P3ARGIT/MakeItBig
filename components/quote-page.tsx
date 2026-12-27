import QuoteForm from './quote-form';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import { copyOf, headerCopy, serviceNames } from '@/lib/copy';
import { isSource, type Locale } from '@/lib/languages';
import { quotePaths } from '@/lib/paths';

export default function QuotePage({ locale }: { locale: Locale }) {
  const { site: t, quote, assistant } = copyOf(locale), { organisation, location, budget, finish, briefingList } = isSource(locale) ? quote : copyOf('en').quote;
  return <><SiteHeader locale={locale} paths={quotePaths} t={headerCopy(locale)} /><main id="content" className="inner quote-page"><div className="quote-intro"><h1>{t.quotePage.title}</h1><p className="lead">{t.quotePage.text}</p></div><QuoteForm locale={locale} t={quote} finishes={assistant.finishes} services={serviceNames(locale)} labels={{ organisation, location, budget, finish, briefingList }} /></main><SiteFooter locale={locale} paths={quotePaths} /></>;
}
