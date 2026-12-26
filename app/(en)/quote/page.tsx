import QuotePage from '@/components/quote-page';
import { pageMeta } from '@/lib/seo';
import { quotePath } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';
export const metadata = pageMeta('en', (l) => quotePath(l), siteCopy.en.quotePage.seo, siteCopy.en.quotePage.description);
export default function Page() { return <QuotePage locale="en" />; }
