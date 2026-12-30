// Limits, headers, notices and refusals. Needs a local server with NOTIFY_WEBHOOK_URL=http://localhost:3022/secret-topic in .dev.vars.
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
const origin = process.env.ORIGIN || 'http://localhost:3000', vars = fs.readFileSync('.dev.vars', 'utf8');
const key = vars.match(/^OWNER_ACCESS_KEY=["']?([^\r\n"']+)/m)[1];
// Every run is another visitor, so that the limits of an earlier run do not count.
const net = () => '2001:db8:' + randomBytes(2).toString('hex') + ':' + randomBytes(2).toString('hex');
const home = net();
async function req(path, { cookie = '', body, raw, owner, ip = home + '::1', headers = {} } = {}) {
  const post = body !== undefined || raw !== undefined;
  const r = await fetch(origin + '/api/' + path, { method: post ? 'POST' : 'GET', headers: { Origin: origin, Cookie: cookie, 'cf-connecting-ip': ip, ...(owner && { Authorization: 'Bearer ' + key }), ...(post && !(raw instanceof FormData) && { 'Content-Type': 'application/json' }), ...headers }, body: raw ?? (post ? JSON.stringify(body) : undefined) });
  const text = await r.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data, headers: r.headers, cookie: r.headers.get('set-cookie')?.split(';')[0] };
}
const visitor = async (ip) => { const r = await req('session', { body: {}, ip }); assert.equal(r.status, 200, JSON.stringify(r.data)); return r; };
const quote = { service: '3d-printing', name: 'Security test', email: 'qa@example.com', description: 'QA only: first request', consent: true, source: 'security-test' };
const dashboard = async () => (await req('owner', { owner: true })).data;
const notices = [], hook = http.createServer((r, res) => { let body = ''; r.on('data', (d) => { body += d; }).on('end', () => { notices.push({ url: r.url, body }); res.writeHead(notices.length === 1 ? 500 : 200).end(); }); }).listen(3022);
const settled = async (n) => { for (let i = 0; i < 60 && notices.length < n; i++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 200)); };

try {
  // Headers, and no script in any page that its own policy would block.
  for (const path of ['/', '/nl/diensten/licht-geluid-elektronica', '/quote', '/owner', '/ja/privacy', '/does-not-exist']) {
    const r = await fetch(origin + path), html = await r.text(), policy = r.headers.get('content-security-policy');
    assert.match(policy, /script-src 'self' 'nonce-[^']+' 'sha256-[^']+'( 'unsafe-eval')?;/, path); assert.match(policy, /frame-ancestors 'none'/);
    assert.match(r.headers.get('strict-transport-security'), /max-age=31536000/); assert.equal(r.headers.get('x-content-type-options'), 'nosniff'); assert.ok(r.headers.get('referrer-policy') && r.headers.get('permissions-policy'), path);
    const nonce = policy.match(/'nonce-([^']+)'/)[1];
    for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>(.*?)<\/script>/gs)) if (code && !/ld\+json/.test(attrs) && !attrs.includes(`nonce="${nonce}"`)) assert.ok(policy.includes(createHash('sha256').update(code).digest('base64')), `blocked script on ${path}: ${code.slice(0, 80)}`);
    if (path === '/owner') { assert.match(r.headers.get('cache-control'), /no-store/); assert.match(r.headers.get('x-robots-tag'), /noindex/); }
  }
  for (const headers of [{ 'Content-Type': 'multipart/form-data; boundary=x' }, { 'Next-Action': 'x' }]) assert.equal((await fetch(origin + '/', { method: 'POST', headers, body: 'x' })).status, 405);
  console.log('PASS headers on pages, and every inline script allowed by the policy');

  // Owner access.
  for (const Authorization of ['', 'Bearer ', 'Bearer ' + key.slice(1), 'Bearer ' + key + 'x']) assert.equal((await req('owner', { headers: { Authorization } })).status, 401);
  const a = await visitor(); assert.match(a.headers.get('set-cookie'), /HttpOnly; SameSite=Strict; Max-Age=604800/);
  assert.equal((await req('status')).data.simulator, false); assert.equal((await req('owner/simulate', { body: { sid: 'x', body: 'y' }, owner: true })).status, 404);
  assert.equal((await req('quote', { cookie: a.cookie, body: quote, headers: { Origin: 'https://unrelated.example' } })).status, 403);
  for (const raw of ['null', '[]', '"x"', '{']) assert.equal((await req('quote', { cookie: a.cookie, raw })).status, 400, raw);
  assert.equal((await req('quote', { cookie: a.cookie, raw: JSON.stringify({ ...quote, description: 'x'.repeat(30000) }) })).status, 413);
  assert.equal((await req('whatsapp/inbound', { raw: 'Body=x', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })).status >= 400, true);
  console.log('PASS owner key, simulator off, other websites, broken and oversized requests');

  // Programs are refused out loud; people keep everything they send.
  for (const extra of [{ trap: 'https://spam.example' }, { elapsed: 300 }]) { const r = await req('quote', { cookie: a.cookie, body: { ...quote, ...extra } }); assert.equal(r.status, 400); assert.match(r.data.error, /not sent.*WhatsApp/); }
  assert.equal((await dashboard()).leads.some((l) => l.code === a.data.conversation.code), false);
  const send = (extra) => req('quote', { cookie: a.cookie, body: { ...quote, trap: '', elapsed: 20000, ...extra } });
  assert.equal((await send()).status, 200); assert.equal((await send()).status, 200);
  assert.equal((await send({ service: 'cnc-sculptures', description: 'QA only: second request', email: '', phone: '0472/27.68.09' })).status, 200);
  assert.equal((await send({ service: 'cnc-sculptures', description: 'QA only: second request', email: '', phone: '0472/27.68.09' })).status, 200);
  const lead = (await dashboard()).leads.find((l) => l.code === a.data.conversation.code);
  assert.equal(lead.phone, '0472/27.68.09'); assert.equal(lead.description.split('first request').length, 2); assert.equal(lead.description.split('second request').length, 2); assert.match(lead.description, /3d-printing, Security test, qa@example\.com/);
  console.log('PASS spam refusals, Belgian phone numbers, and a second request that keeps the first');

  // One notice for each new request, sent again after a failure, without personal data.
  await settled(3); assert.equal(notices.length, 3);
  assert.ok(notices.every((n) => n.url === '/secret-topic' && JSON.parse(n.body).text.includes(a.data.conversation.code)));
  assert.doesNotMatch(JSON.stringify(notices), /Security test|example\.com|0472|QA only/);
  assert.equal((await req('owner/notify-test', { body: {}, owner: true })).status, 200); assert.equal((await dashboard()).notify.last.ok, true);
  assert.doesNotMatch(JSON.stringify(await dashboard()), /secret-topic/);
  console.log('PASS notices: one per request, retried, no personal data');

  // Files.
  const file = (name, content) => { const raw = new FormData(); raw.append('file', new File([content], name)); return req('upload', { cookie: a.cookie, raw }); };
  assert.equal((await file('a.html', '<script>')).status, 400); assert.equal((await file('a.png', '<script>')).status, 400);
  // The development server passes requests on through its own proxy, which sometimes breaks off on a large one and answers 500 as a page. Our own answers are always JSON.
  let big; for (let i = 0; i < 4; i++) { big = await file('big.pdf', '%PDF-' + 'x'.repeat(12 * 1024 * 1024)); if (big.status !== 500 || big.data?.error) break; }
  assert.equal(big.status, 413);
  const good = await file('x'.repeat(115) + '𝒜𝒜𝒜.pdf', '%PDF-1.4'); assert.equal(good.status, 200, JSON.stringify(good.data));
  const got = await req('files/' + good.data.id, { cookie: a.cookie }); assert.equal(got.status, 200); assert.match(got.headers.get('content-security-policy'), /sandbox/); assert.match(got.headers.get('content-disposition'), /^attachment/);
  assert.equal((await req('files/' + good.data.id, { cookie: (await visitor()).cookie })).status, 404);
  console.log('PASS uploads: type, content, size and privacy');

  // Limits count per address; an IPv6 connection cannot escape by changing its last half.
  const busy = net(), statuses = [];
  for (let i = 0; i < 32; i++) statuses.push((await req('session', { body: {}, ip: `${busy}::${(i + 1).toString(16)}` })).status);
  assert.deepEqual([statuses.filter((s) => s === 200).length, statuses.at(-1)], [30, 429]); await visitor(net() + '::1');
  console.log('PASS limits per address');
} finally {
  hook.close(); hook.closeAllConnections();
  for (const l of (await dashboard()).leads.filter((x) => x.source === 'security-test')) assert.equal((await req('owner/delete-project', { body: { id: l.conversation_id }, owner: true })).status, 200);
}
