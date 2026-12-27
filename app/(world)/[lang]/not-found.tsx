import { lang } from 'next/root-params';
import NotFoundPage from '@/components/not-found-page';
import { worldLocale } from '@/lib/copy';
export default async function NotFound() { return <NotFoundPage locale={worldLocale(String(await lang())) ?? 'en'} />; }
