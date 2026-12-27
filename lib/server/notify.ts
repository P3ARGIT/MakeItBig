import { waitUntil } from 'cloudflare:workers';
import { config, now, sql } from './store';

const last = 'notify_last';
export const notifyReady = () => /^(https:|http:\/\/localhost)/.test(config().NOTIFY_WEBHOOK_URL || '');
export const notifyState = async () => ({ ready: notifyReady(), last: JSON.parse((await sql('SELECT value FROM settings WHERE key=?', last).first<{ value: string }>())?.value || 'null') as { ok: boolean; at: number } | null });

/** ntfy shows the plain text it receives. Slack, Teams, Telegram and similar services read `text`, Discord reads `content`. */
export async function sendNotice(text: string) {
  const url = config().NOTIFY_WEBHOOK_URL!, plain = /(^|\.)ntfy\./.test(new URL(url).hostname);
  let ok = false;
  for (const wait of [0, 1000, 5000]) {
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    // The address is a secret, so only the outcome goes into the log.
    const status = await fetch(url, { method: 'POST', headers: { 'Content-Type': plain ? 'text/plain' : 'application/json' }, body: plain ? text : JSON.stringify({ text, content: text }), signal: AbortSignal.timeout(8000) }).then((r) => r.status, () => 0);
    ok = status >= 200 && status < 300;
    if (ok) break;
    console.error('Notice not accepted, status', status);
  }
  await sql('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', last, JSON.stringify({ ok, at: now() })).run();
  return ok;
}

/** A short message to Dries, after the answer to the visitor. Never put personal data in it: it passes through another company. */
export function notify(text: string) {
  if (notifyReady()) waitUntil(sendNotice(text).catch(() => console.error('Notice failed')));
}
