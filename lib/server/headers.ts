import { gather, growOnLoad } from '../type-motion';

/** On every answer, pages and data alike. */
export const baseHeaders = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  'X-Frame-Options': 'DENY',
};

/** The one script that stands in the page itself: components/type-start.tsx. It is allowed by its fingerprint, so this text must stay the same as there. */
const typeStart = `(${String(growOnLoad)})(document.currentScript.previousElementSibling.querySelector('.grow'),${String(gather)})`;
let fingerprint: Promise<string> | undefined;
const sha256 = async (text: string) => `'sha256-${btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))))}'`;

/** Scripts only with this request's nonce, which vinext copies onto its own. Styles stay open: React writes style attributes. While developing, React needs eval for its error messages. */
export const pagePolicy = async (nonce: string) => [
  "default-src 'self'",
  `script-src 'self' 'nonce-${nonce}' ${await (fingerprint ??= sha256(typeStart))}${import.meta.env.DEV ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ');
