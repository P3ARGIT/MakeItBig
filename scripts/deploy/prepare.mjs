// Makes what the site needs in the Cloudflare account, once, and works out its address. Safe to run again.
// Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID; SITE_DOMAIN is optional. Hands the results to the next steps.
import { appendFileSync, readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, SITE_DOMAIN = '', GITHUB_ENV, CLOUDFLARE_API_BASE_URL: base = 'https://api.cloudflare.com/client/v4' } = process.env;
const stop = (text) => { console.log('::error::' + text); process.exit(1); };
if (!token || !account) stop('CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are not set. See docs/DEPLOY.md.');
const { name: worker, d1_databases: [{ database_name: database }], r2_buckets: [{ bucket_name: bucket }] } = JSON.parse(readFileSync(new URL('../../wrangler.json', import.meta.url), 'utf8'));

/** The answer, or the error code when it is one of `expected`. Anything else stops the deployment. */
async function api(path, { method = 'GET', body, headers, expected = [] } = {}) {
  const r = await fetch(`${base}/accounts/${account}/${path}`, { method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
  const data = await r.json().catch(() => null), error = data?.errors?.[0];
  if (r.ok && data?.success) return { result: data.result };
  if (error && expected.includes(error.code)) return { code: error.code };
  const hint = r.status === 401 || r.status === 403 || error?.code === 10000 ? ' Check the token and its permissions in docs/DEPLOY.md.' : '';
  return stop(`Cloudflare refused ${method} ${path.split('?')[0]}: ${error ? `${error.message} (${error.code})` : 'HTTP ' + r.status}.${hint}`);
}

// Visitors' details stay in the European Union: both stores are made there, which cannot be changed afterwards.
const found = (await api('d1/database?per_page=100&name=' + database)).result.find((d) => d.name === database);
const d1 = found ?? (await api('d1/database', { method: 'POST', body: { name: database, jurisdiction: 'eu' } })).result;
console.log(`Database ${database}: ${found ? 'found' : 'created'}`);

// R2 answers 10042 until it is switched on in the dashboard, which asks for a payment card. Without it the site has no uploads.
const eu = { 'cf-r2-jurisdiction': 'eu' }, off = 10042, absent = 10006;
let files = await api('r2/buckets/' + bucket, { headers: eu, expected: [off, absent] });
if (files.code === absent) files = await api('r2/buckets', { method: 'POST', headers: eu, body: { name: bucket }, expected: [off] });
if (files.code === off) console.log('::warning::R2 is not switched on in Cloudflare, so visitors cannot add files. See "Uploads" in docs/DEPLOY.md.');
else console.log(`File storage ${bucket}: ready`);

const domain = SITE_DOMAIN.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '');
if (domain && !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(domain)) stop('SITE_DOMAIN must look like example.be');
async function workersAddress() {
  const now = await api('workers/subdomain', { expected: [10007] });
  if (now.result?.subdomain) return now.result.subdomain;
  for (const subdomain of ['makeitbig-studio', 'makeitbig-ranst', 'makeitbig-' + randomBytes(3).toString('hex')]) {
    const made = await api('workers/subdomain', { method: 'PUT', body: { subdomain }, expected: [10031] });
    if (made.result) return made.result.subdomain;
  }
  return stop('No free workers.dev name. Choose one in Cloudflare under Workers & Pages.');
}
const origin = 'https://' + (domain || `${worker}.${await workersAddress()}.workers.dev`);
console.log('Address: ' + origin);

const out = { NEXT_PUBLIC_SITE_ORIGIN: origin, D1_ID: d1.uuid, R2_READY: files.code === off ? '' : 'true', DOMAIN: domain };
if (GITHUB_ENV) appendFileSync(GITHUB_ENV, Object.entries(out).map(([k, v]) => `${k}=${v}\n`).join(''));
else console.log(out);
