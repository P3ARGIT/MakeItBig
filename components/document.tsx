import { Archivo } from 'next/font/google';
import type { Metadata, Viewport } from 'next';
import CampaignAttribution from './campaign-attribution';
import LanguageMemory from './language-memory';
import { language, type Locale } from '@/lib/languages';
import { siteOrigin } from '@/lib/paths';
import '@/app/globals.css';
import '@/app/site.css';
import '@/app/scroll.css';
import '@/app/type.css';
import '@/app/assistant.css';
import '@/app/language.css';
import '@/app/world.css';
import '@/app/feel.css';

const archivo = Archivo({ variable: '--font-archivo', subsets: ['latin'], axes: ['wdth'], display: 'swap' });

export const baseMetadata: Metadata = { metadataBase: new URL(siteOrigin), title: 'MAKE IT BIG', icons: { icon: [{ url: '/favicon.ico', sizes: '48x48' }, { url: '/favicon.svg', type: 'image/svg+xml' }], apple: '/apple-touch-icon.png' }, manifest: '/site.webmanifest' };
export const baseViewport: Viewport = { themeColor: '#ffffff' };

/** Each language has its own root layout, so `<html lang>` is right in the served HTML. */
export default function Document({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <html lang={locale} dir={language(locale).dir}><body className={archivo.variable}><CampaignAttribution /><LanguageMemory />{children}</body></html>;
}
