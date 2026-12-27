import { Archivo } from 'next/font/google';
import type { Metadata, Viewport } from 'next';
import CampaignAttribution from './campaign-attribution';
import { siteOrigin, type Locale } from '@/lib/services';
import '@/app/globals.css';
import '@/app/site.css';
import '@/app/scroll.css';
import '@/app/type.css';
import '@/app/assistant.css';

const archivo = Archivo({ variable: '--font-archivo', subsets: ['latin'], axes: ['wdth'], display: 'swap' });

export const baseMetadata: Metadata = { metadataBase: new URL(siteOrigin), title: 'MAKE IT BIG', icons: { icon: '/favicon.svg' } };
export const baseViewport: Viewport = { themeColor: '#ffffff' };

/** Each language has its own root layout, so `<html lang>` is right in the served HTML. */
export default function Document({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <html lang={locale}><body className={archivo.variable}><CampaignAttribution />{children}</body></html>;
}
