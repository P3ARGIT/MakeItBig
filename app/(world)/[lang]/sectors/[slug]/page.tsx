import { notFound } from 'next/navigation';
import SectorPage from '@/components/sector-page';
import { worldLocale } from '@/lib/copy';
import { sectorOf, sectorSlugs } from '@/lib/paths';
import { sectorMeta } from '@/lib/seo';
type Props = { params: Promise<{ lang: string; slug: string }> };
export const generateStaticParams = () => sectorSlugs.map((slug) => ({ slug }));
export async function generateMetadata({ params }: Props) { const { lang, slug: word } = await params, l = worldLocale(lang), slug = l && sectorOf(l, word); return slug ? sectorMeta(l, slug) : {}; }
export default async function Page({ params }: Props) { const { lang, slug } = await params, l = worldLocale(lang) ?? notFound(); return <SectorPage slug={sectorOf(l, slug) ?? notFound()} locale={l} />; }
