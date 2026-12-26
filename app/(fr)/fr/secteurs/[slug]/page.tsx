import SectorPage from '@/components/sector-page';
import { sectorMeta } from '@/lib/seo';
import { isSector, sectorSlugs } from '@/lib/services';
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => sectorSlugs.map((slug) => ({ slug }));
export async function generateMetadata({ params }: Props) { const { slug } = await params; return isSector(slug) ? sectorMeta('fr', slug) : {}; }
export default async function Page({ params }: Props) { return <SectorPage slug={(await params).slug} locale="fr" />; }
