import { notFound } from 'next/navigation';
import SectorPage from '@/components/sector-page';
import { sectorMeta } from '@/lib/seo';
import { sectorOf, sectorSlugs, sectorWord } from '@/lib/paths';
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => sectorSlugs.map((slug) => ({ slug: sectorWord('fr', slug) }));
export async function generateMetadata({ params }: Props) { const slug = sectorOf('fr', (await params).slug); return slug ? sectorMeta('fr', slug) : {}; }
export default async function Page({ params }: Props) { return <SectorPage slug={sectorOf('fr', (await params).slug) ?? notFound()} locale="fr" />; }
