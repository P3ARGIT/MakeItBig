import Document, { baseMetadata, baseViewport } from '@/components/document';
import { worldLocale, worldLocales } from '@/lib/copy';
export const metadata = baseMetadata;
export const viewport = baseViewport;
/** All languages without a folder of their own. Any other first word in an address is a 404. */
export const dynamicParams = false;
export const generateStaticParams = () => worldLocales.map((l) => ({ lang: l.toLowerCase() }));
export default async function Layout({ params, children }: { params: Promise<{ lang: string }>; children: React.ReactNode }) { return <Document locale={worldLocale((await params).lang) ?? 'en'}>{children}</Document>; }
