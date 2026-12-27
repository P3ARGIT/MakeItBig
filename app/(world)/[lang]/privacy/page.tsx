import { notFound } from 'next/navigation';
import PrivacyPage, { privacyMeta } from '@/components/privacy-page';
import { worldLocale } from '@/lib/copy';
type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props) { const l = worldLocale((await params).lang); return l ? privacyMeta(l) : {}; }
export default async function Page({ params }: Props) { return <PrivacyPage locale={worldLocale((await params).lang) ?? notFound()} />; }
