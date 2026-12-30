import HomePage from '@/components/home-page';
import { homeMeta } from '@/lib/seo';
export const metadata = homeMeta('fr');
export default function Page() { return <HomePage locale="fr" />; }
