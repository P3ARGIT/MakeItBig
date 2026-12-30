import { db, sql, uid, now, type Conversation } from './store';
import { ensure, textField } from './security';
import { notify } from './notify';
import { isService } from '../services';

export const leadStages = ['new', 'qualified', 'quoted', 'won', 'lost'];
const earlier = '\n\n--- Earlier request: ';
type Stored = { service: string; name: string; email: string; phone: string; description: string; deadline: string };

/** `limit` runs for a new request only, so that sending the same one again always works. */
export async function submitLead(c: Conversation, data: Record<string, unknown>, origin: string, limit: () => Promise<void>) {
  ensure(c.state !== 'CLOSED', 409, 'This project is closed.');
  // Programs fill in the field that people cannot see, and are done in a second. Say so: a person who gets here must know that nothing was sent.
  ensure(!data.trap && (data.elapsed === undefined || Number(data.elapsed) >= 2500), 400, 'Your request was not sent. Please try again, or message Dries on WhatsApp: +32 472 27 68 09.');
  ensure(data.consent === true, 400, 'Please agree to share your details with Dries.');
  const service = textField(data.service, 60);
  ensure(isService(service), 400, 'Choose a service.');
  const name = textField(data.name, 120), written = textField(data.description, 4000);
  const email = textField(data.email || '', 254, true), phone = textField(data.phone || '', 60, true);
  ensure(email || phone, 400, 'Provide an email address or phone number so Dries can reply.');
  ensure(!email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 400, 'Enter a valid email address.');
  // People write numbers in many ways, such as 0472/27.68.09. Only the digits count.
  ensure(!phone || phone.replace(/\D/g, '').length >= 7, 400, 'Enter a valid phone number.');
  const deadline = textField(data.deadline || '', 100, true);
  const attribution = textField(data.source || 'direct', 160, true);
  const campaign = textField(data.campaign || '', 160, true);
  const timestamp = now();
  // One browser keeps one project for a week. A second request must not wipe out the first, so the first stays below it.
  const old = await sql('SELECT service,name,email,phone,description,deadline FROM leads WHERE conversation_id=?', c.id).first<Stored>();
  const again = !!old && old.service === service && (old.description === written || old.description.startsWith(written + earlier));
  if (!again) await limit();
  const description = again ? old.description : old ? (written + earlier + [old.service, old.name, old.email, old.phone, old.deadline].filter(Boolean).join(', ') + '\n' + old.description).slice(0, 20000) : written;
  await db().batch([
    sql(`INSERT INTO leads(id,conversation_id,service,name,email,phone,description,deadline,source,campaign,stage,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,'new',?,?) ON CONFLICT(conversation_id) DO UPDATE SET
      service=excluded.service,name=excluded.name,email=excluded.email,phone=excluded.phone,description=excluded.description,deadline=excluded.deadline,updated_at=excluded.updated_at${again ? '' : ',stage=excluded.stage,created_at=excluded.created_at'}`,
      uid(), c.id, service, name, email, phone, description, deadline, attribution || 'direct', campaign, timestamp, timestamp),
    sql('UPDATE conversations SET summary=?,contact=? WHERE id=?', description.slice(0, 4000), [name, email, phone].filter(Boolean).join(' · '), c.id),
  ]);
  if (!again) notify(`Nieuwe offerteaanvraag ${c.code} (${service}). Bekijk ze op ${origin}/owner`);
  return { saved: true, code: c.code };
}
