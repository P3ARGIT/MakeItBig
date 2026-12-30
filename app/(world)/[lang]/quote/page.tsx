import { notFound } from 'next/navigation';
import QuotePage from '@/components/quote-page';
import { worldLocale } from '@/lib/copy';
import { quoteMeta } from '@/lib/seo';
type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props) { const l = worldLocale((await params).lang); return l ? quoteMeta(l) : {}; }
export default async function Page({ params }: Props) { return <QuotePage locale={worldLocale((await params).lang) ?? notFound()} />; }
