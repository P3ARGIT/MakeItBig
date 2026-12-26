/* Pre-sized WebP renders; no image optimizer is configured for this host. */
/* oxlint-disable next/no-img-element */
export default function Visual({ name, alt, sizes = '100vw', priority = false }: { name: string; alt: string; sizes?: string; priority?: boolean }) {
  const wide = name === 'big' || name.startsWith('he');
  return <img src={`/visuals/${name}-1440.webp`} srcSet={[720, 1440].map((w) => `/visuals/${name}-${w}.webp ${w}w`).join(', ')} sizes={sizes} width={1440} height={wide ? 810 : 1080} alt={alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" />;
}
