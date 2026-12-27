import { notFound } from 'next/navigation';
import ServicePage from '@/components/service-page';
import { worldLocale } from '@/lib/copy';
import { isService, serviceSlugs } from '@/lib/paths';
import { serviceMeta } from '@/lib/seo';
type Props = { params: Promise<{ lang: string; slug: string }> };
export const generateStaticParams = () => serviceSlugs.map((slug) => ({ slug }));
export async function generateMetadata({ params }: Props) { const { lang, slug } = await params, l = worldLocale(lang); return l && isService(slug) ? serviceMeta(l, slug) : {}; }
export default async function Page({ params }: Props) { const { lang, slug } = await params; return <ServicePage slug={slug} locale={worldLocale(lang) ?? notFound()} />; }
