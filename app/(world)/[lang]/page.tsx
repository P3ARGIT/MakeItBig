import { notFound } from 'next/navigation';
import HomePage from '@/components/home-page';
import { worldLocale } from '@/lib/copy';
import { homeMeta } from '@/lib/seo';
type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props) { const l = worldLocale((await params).lang); return l ? homeMeta(l) : {}; }
export default async function Page({ params }: Props) { return <HomePage locale={worldLocale((await params).lang) ?? notFound()} />; }
