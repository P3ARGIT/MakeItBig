import { notFound } from 'next/navigation';
import SectorPage from '@/components/sector-page';
import { sectorMeta } from '@/lib/seo';
import { sectorOf, sectorSlugs, sectorWord } from '@/lib/paths';
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => sectorSlugs.map((slug) => ({ slug: sectorWord('nl', slug) }));
export async function generateMetadata({ params }: Props) { const slug = sectorOf('nl', (await params).slug); return slug ? sectorMeta('nl', slug) : {}; }
export default async function Page({ params }: Props) { return <SectorPage slug={sectorOf('nl', (await params).slug) ?? notFound()} locale="nl" />; }
