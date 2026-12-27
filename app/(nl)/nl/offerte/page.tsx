import QuotePage from '@/components/quote-page';
import { quoteMeta } from '@/lib/seo';
export const metadata = quoteMeta('nl');
export default function Page() { return <QuotePage locale="nl" />; }
