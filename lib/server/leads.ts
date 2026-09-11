import { db, sql, uid, now, type Conversation } from './store';
import { ensure, textField } from './security';
import { serviceSlugs } from '../services';

export const leadStages = ['new', 'qualified', 'quoted', 'won', 'lost'];
export async function submitLead(c: Conversation, data: Record<string, unknown>) {
  ensure(c.state !== 'CLOSED', 409, 'This project is closed.');
  ensure(data.consent === true, 400, 'Please agree to share your details with Dries.');
  const service = textField(data.service, 60);
  ensure(serviceSlugs.includes(service as typeof serviceSlugs[number]), 400, 'Choose a service.');
  const name = textField(data.name, 120), description = textField(data.description, 4000);
  const email = textField(data.email || '', 254, true), phone = textField(data.phone || '', 60, true);
  ensure(email || phone, 400, 'Provide an email address or phone number so Dries can reply.');
  ensure(!email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 400, 'Enter a valid email address.');
  ensure(!phone || (/^[+\d\s().-]+$/.test(phone) && phone.replace(/\D/g, '').length >= 7), 400, 'Enter a valid phone number.');
  const deadline = textField(data.deadline || '', 100, true);
  const attribution = textField(data.source || 'direct', 160, true);
  const campaign = textField(data.campaign || '', 160, true);
  const timestamp = now();
  await db().batch([
    sql(`INSERT INTO leads(id,conversation_id,service,name,email,phone,description,deadline,source,campaign,stage,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,'new',?,?) ON CONFLICT(conversation_id) DO UPDATE SET
      service=excluded.service,name=excluded.name,email=excluded.email,phone=excluded.phone,description=excluded.description,deadline=excluded.deadline,updated_at=excluded.updated_at`,
      uid(), c.id, service, name, email, phone, description, deadline, attribution || 'direct', campaign, timestamp, timestamp),
    sql('UPDATE conversations SET summary=?,contact=? WHERE id=?', description, [name, email, phone].filter(Boolean).join(' · '), c.id),
  ]);
  return { saved: true, code: c.code };
}
