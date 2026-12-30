import { notFound } from 'next/navigation';
import SectorPage from '@/components/sector-page';
import { sectorMeta } from '@/lib/seo';
import { sectorOf, sectorSlugs, sectorWord } from '@/lib/paths';
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => sectorSlugs.map((slug) => ({ slug: sectorWord('en', slug) }));
export async function generateMetadata({ params }: Props) { const slug = sectorOf('en', (await params).slug); return slug ? sectorMeta('en', slug) : {}; }
export default async function Page({ params }: Props) { return <SectorPage slug={sectorOf('en', (await params).slug) ?? notFound()} locale="en" />; }
