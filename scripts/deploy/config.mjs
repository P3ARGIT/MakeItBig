// Turns the build's own dist/server/wrangler.json into the one for the live site. Run after prepare.mjs and the build.
import { readFileSync, writeFileSync } from 'node:fs';

const { NEXT_PUBLIC_SITE_ORIGIN: origin, D1_ID, R2_READY, DOMAIN, SECRETS_FILE, GITHUB_SHA = 'local' } = process.env;
const stop = (text) => { console.log('::error::' + text); process.exit(1); };
if (!origin || !/^[0-9a-f-]{36}$/.test(D1_ID ?? '')) stop('Run scripts/deploy/prepare.mjs first.');

const file = new URL('../../dist/server/wrangler.json', import.meta.url), config = JSON.parse(readFileSync(file, 'utf8'));
config.vars = { ...config.vars, PUBLIC_ORIGIN: origin };
config.d1_databases[0].database_id = D1_ID;
if (R2_READY) config.r2_buckets[0].jurisdiction = 'eu'; else config.r2_buckets = [];
// The workers.dev address keeps working next to an own domain, so links shared earlier do not break.
config.workers_dev = true;
if (DOMAIN) config.routes = [{ pattern: DOMAIN, custom_domain: true }];
writeFileSync(file, JSON.stringify(config, null, 2));
// The smoke test waits for this file, so that it never tests the previous version.
writeFileSync(new URL('../../dist/client/version.txt', import.meta.url), GITHUB_SHA);

// Only the secrets that exist: the ones left out keep the value they have in Cloudflare.
if (SECRETS_FILE) {
  const names = ['OWNER_ACCESS_KEY', 'OPENAI_API_KEY', 'OPENAI_MODEL', 'OWNER_WHATSAPP', 'OWNER_OPT_IN', 'TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_SENDER', 'TWILIO_CONTENT_SID'];
  const secrets = Object.fromEntries(names.map((n) => [n, process.env[n]?.trim()]).filter(([, v]) => v));
  if (!secrets.OWNER_ACCESS_KEY) console.log('::warning::OWNER_ACCESS_KEY is not set in GitHub. Unless Cloudflare already has one, /owner stays locked and old projects are not cleaned up. See docs/DEPLOY.md.');
  else if (!/^[!-~]{32,}$/.test(secrets.OWNER_ACCESS_KEY)) stop('OWNER_ACCESS_KEY must have at least 32 letters, digits or signs, without spaces.');
  writeFileSync(SECRETS_FILE, JSON.stringify(secrets), { mode: 0o600 });
}
console.log(`Ready for ${origin}: database, ${R2_READY ? 'uploads' : 'no uploads'}${DOMAIN ? ', own domain' : ''}`);
