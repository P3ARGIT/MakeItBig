import { notFound } from 'next/navigation';
import ServicePage from '@/components/service-page';
import { serviceOf, serviceSlugs, serviceWord } from '@/lib/paths';
import { serviceMeta } from '@/lib/seo';
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => serviceSlugs.map((slug) => ({ slug: serviceWord('fr', slug) }));
export async function generateMetadata({ params }: Props) { const slug = serviceOf('fr', (await params).slug); return slug ? serviceMeta('fr', slug) : {}; }
export default async function Page({ params }: Props) { return <ServicePage slug={serviceOf('fr', (await params).slug) ?? notFound()} locale="fr" />; }
