import ServicePage from '@/components/service-page';
import { serviceSlugs, serviceContent, servicePath, siteOrigin } from '@/lib/services';
export function generateStaticParams() { return serviceSlugs.map(slug => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const item = serviceContent.en[serviceSlugs.indexOf(slug as typeof serviceSlugs[number])];
  return item ? { title: `${item.name} in Ranst, near Antwerp | MAKE IT BIG`, description: item.intro, alternates: { canonical: siteOrigin + servicePath('en', slug), languages: { en: siteOrigin + servicePath('en', slug), nl: siteOrigin + servicePath('nl', slug) } } } : {};
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) { return <ServicePage slug={(await params).slug} locale="en" />; }
