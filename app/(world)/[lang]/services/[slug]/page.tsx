import { notFound } from 'next/navigation';
import ServicePage from '@/components/service-page';
import { worldLocale } from '@/lib/copy';
import { serviceOf, serviceSlugs, serviceWord } from '@/lib/paths';
import { serviceMeta } from '@/lib/seo';
type Props = { params: Promise<{ lang: string; slug: string }> };
export const generateStaticParams = () => serviceSlugs.map((slug) => ({ slug: serviceWord('en', slug) }));
export async function generateMetadata({ params }: Props) { const { lang, slug: word } = await params, l = worldLocale(lang), slug = l && serviceOf(l, word); return slug ? serviceMeta(l, slug) : {}; }
export default async function Page({ params }: Props) { const { lang, slug } = await params, l = worldLocale(lang) ?? notFound(); return <ServicePage slug={serviceOf(l, slug) ?? notFound()} locale={l} />; }
