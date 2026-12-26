import ServicePage from '@/components/service-page';
import { serviceMeta } from '@/lib/seo';
import { isService, serviceSlugs } from '@/lib/services';
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => serviceSlugs.map((slug) => ({ slug }));
export async function generateMetadata({ params }: Props) { const { slug } = await params; return isService(slug) ? serviceMeta('fr', slug) : {}; }
export default async function Page({ params }: Props) { return <ServicePage slug={(await params).slug} locale="fr" />; }
