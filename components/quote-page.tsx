import QuoteForm from './quote-form';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import { quotePath, type Locale } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';

export default function QuotePage({ locale }: { locale: Locale }) {
  const t = siteCopy[locale], paths = { nl: quotePath('nl'), fr: quotePath('fr'), en: quotePath('en') };
  return <><SiteHeader locale={locale} paths={paths} /><main id="content" className="inner quote-page"><div className="quote-intro"><h1>{t.quotePage.title}</h1><p className="lead">{t.quotePage.text}</p></div><QuoteForm locale={locale} /></main><SiteFooter locale={locale} paths={paths} /></>;
}
