import { NextResponse, type NextRequest } from 'next/server';
import { baseHeaders, pagePolicy } from '@/lib/server/headers';

/** Security headers of every page. The API sets its own, and files come straight from Cloudflare (public/_headers). */
export default async function proxy(request: NextRequest) {
  // Pages have no forms or server actions of their own: all data goes to /api. Nothing else needs to be read, so it is refused here.
  if (!['GET', 'HEAD'].includes(request.method)) return new NextResponse(null, { status: 405, headers: { ...baseHeaders, Allow: 'GET, HEAD' } });
  const response = NextResponse.next(), nonce = btoa(crypto.randomUUID());
  for (const [name, value] of Object.entries(baseHeaders)) response.headers.set(name, value);
  response.headers.set('Content-Security-Policy', await pagePolicy(nonce));
  // Always fresh, but the back button may show the page as it was.
  response.headers.set('Cache-Control', 'private, no-cache');
  if (request.nextUrl.pathname.startsWith('/owner')) { response.headers.set('X-Robots-Tag', 'noindex, nofollow'); response.headers.set('Cache-Control', 'private, no-store'); }
  return response;
}
export const config = { matcher: ['/((?!api/|_next/|assets/|visuals/|models/|flags/|og/).*)'] };
