import QuotePage from '@/components/quote-page';
import { pageMeta } from '@/lib/seo';
import { quotePath } from '@/lib/services';
import { siteCopy } from '@/lib/site-copy';
export const metadata = pageMeta('fr', (l) => quotePath(l), siteCopy.fr.quotePage.seo, siteCopy.fr.quotePage.description);
export default function Page() { return <QuotePage locale="fr" />; }
