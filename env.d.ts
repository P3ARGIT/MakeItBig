declare namespace Cloudflare {
  interface Env {
    FILES: R2Bucket;
  }
}
interface ImportMeta { readonly env: { readonly DEV: boolean }; glob<T>(pattern: string | string[], options: { eager: true; import: 'default' }): Record<string, T> }
declare module 'next/root-params' { export function lang(): Promise<string | undefined> }
