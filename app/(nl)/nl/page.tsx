import HomePage from '@/components/home-page';
import { homeMeta } from '@/lib/seo';
export const metadata = homeMeta('nl');
export default function Page() { return <HomePage locale="nl" />; }
