import assert from 'node:assert/strict';
import fs from 'node:fs';
const origin = process.env.ORIGIN || 'http://localhost:3000';
const key = fs.readFileSync('.dev.vars', 'utf8').match(/^OWNER_ACCESS_KEY=["']?([^\r\n"']+)/m)?.[1];
assert.ok(key, 'Local owner key is required for integration tests');
async function req(path, cookie = '', body, owner = false) {
  const response = await fetch(origin + '/api/' + path, { method: body === undefined ? 'GET' : 'POST', headers: { Origin: origin, Cookie: cookie, ...(owner ? { Authorization: 'Bearer ' + key } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
  let data; try { data = await response.json(); } catch { data = null; }
  return { status: response.status, data, cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
const a = await req('session', '', {}), b = await req('session', '', {});
assert.equal(a.status, 200); assert.equal(b.status, 200);
const ca = a.cookie, cb = b.cookie;
const payload = { service: 'cnc-sculptures', name: 'Quote integration test', description: 'QA only: outdoor sculptural letters, dimensions to discuss.', deadline: 'Flexible', email: 'qa@example.com', consent: true, source: 'integration-test', campaign: 'service-page' };
const ids = [];
try {
  assert.equal((await req('quote', '', payload)).status, 401);
  assert.equal((await req('quote', ca, { ...payload, email: '' })).status, 400);
  assert.equal((await req('quote', ca, { ...payload, email: 'invalid' })).status, 400);
  assert.equal((await req('quote', ca, { ...payload, service: 'unknown' })).status, 400);
  assert.equal((await req('quote', ca, { ...payload, consent: false })).status, 400);
  const submitted = await req('quote', ca, payload); assert.equal(submitted.status, 200);
  const retry = await req('quote', ca, payload); assert.equal(retry.data.code, submitted.data.code);
  assert.equal((await req('quote', cb, { ...payload, email: '', phone: '+32 472 27 68 09' })).status, 200);
  const dash = await req('owner', '', undefined, true); assert.equal(dash.status, 200);
  const lead = dash.data.leads.find(l => l.code === submitted.data.code); assert.ok(lead);
  ids.push(...dash.data.leads.filter(l => l.source === 'integration-test').map(l => l.conversation_id));
  assert.equal(dash.data.leads.filter(l => l.code === submitted.data.code).length, 1);
  assert.equal(lead.source, 'integration-test'); assert.equal(lead.campaign, 'service-page');
  assert.equal((await req('owner/lead', ca, { id: lead.id, stage: 'won' })).status, 401);
  assert.equal((await req('owner/lead', '', { id: lead.id, stage: 'invalid' }, true)).status, 400);
  assert.equal((await req('owner/lead', '', { id: lead.id, stage: 'qualified' }, true)).status, 200);
  assert.equal((await req('owner', '', undefined, true)).data.leads.find(l => l.id === lead.id).stage, 'qualified');
  const form = new FormData(); form.append('file', new File(['%PDF-1.4\n% QA\n%%EOF'], 'quote-test.pdf', { type: 'application/pdf' }));
  const upload = await fetch(origin + '/api/upload', { method: 'POST', headers: { Origin: origin, Cookie: ca }, body: form });
  assert.equal(upload.status, 200); const file = await upload.json();
  assert.equal((await req('files/' + file.id, cb)).status, 404);
  assert.equal((await req('owner/project?id=' + lead.conversation_id, '', undefined, true)).data.files.some(f => f.id === file.id), true);
  const denied = await fetch(origin + '/api/quote', { method: 'POST', headers: { Origin: 'https://unrelated.example', Cookie: ca, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  assert.equal(denied.status, 403);
  for (const route of ['/services/cnc-sculptures', '/nl/diensten/interactive-sculptures', '/quote', '/nl/offerte', '/sitemap.xml', '/robots.txt']) assert.equal((await fetch(origin + route)).status, 200, route);
  assert.equal((await fetch(origin + '/services/invalid')).status, 404);
  console.log('PASS quote validation, contact requirement, idempotent persistence, attribution, owner-only pipeline, private uploads, CSRF and service/SEO routes');
} finally {
  for (const id of new Set(ids)) assert.equal((await req('owner/delete-project', '', { id }, true)).status, 200);
}
