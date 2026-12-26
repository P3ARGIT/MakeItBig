import QuotePage from '@/components/quote-page';
import { pageMeta } from '@/lib/seo';
import { quotePath } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';
export const metadata = pageMeta('nl', (l) => quotePath(l), siteCopy.nl.quotePage.seo, siteCopy.nl.quotePage.description);
export default function Page() { return <QuotePage locale="nl" />; }
