import { notFound } from 'next/navigation';
import SectorPage from '@/components/sector-page';
import { worldLocale } from '@/lib/copy';
import { isSector, sectorSlugs } from '@/lib/paths';
import { sectorMeta } from '@/lib/seo';
type Props = { params: Promise<{ lang: string; slug: string }> };
export const generateStaticParams = () => sectorSlugs.map((slug) => ({ slug }));
export async function generateMetadata({ params }: Props) { const { lang, slug } = await params, l = worldLocale(lang); return l && isSector(slug) ? sectorMeta(l, slug) : {}; }
export default async function Page({ params }: Props) { const { lang, slug } = await params; return <SectorPage slug={slug} locale={worldLocale(lang) ?? notFound()} />; }
