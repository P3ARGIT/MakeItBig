import Document, { baseMetadata, baseViewport } from '@/components/document';
export const metadata = baseMetadata;
export const viewport = baseViewport;
export default function Layout({ children }: { children: React.ReactNode }) { return <Document locale="fr">{children}</Document>; }
