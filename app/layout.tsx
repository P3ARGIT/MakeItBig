import CampaignAttribution from '@/components/campaign-attribution';
import type { Metadata } from 'next';
import { Geist, Geist_Mono, Anton } from 'next/font/google';
import './globals.css';
import './studio.css';
import './details.css';
import './final-refinements.css';
import './marketing.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const anton = Anton({weight:'400',variable:'--font-display',subsets:['latin']});
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'MAKE IT BIG — Ideas, made physical.',
  description: '3D printing, CNC sculptures and 3D modeling. Start with an idea. Make it physical.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${anton.variable} antialiased`}
      >
        <CampaignAttribution/>{children}
      </body>
    </html>
  );
}
