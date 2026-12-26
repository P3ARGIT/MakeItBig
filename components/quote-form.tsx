'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { homePath, isService, services, serviceSlugs, whatsapp, type Locale } from '@/lib/services';
import { quoteCopy } from '@/lib/quote-copy';
import { assistantCopy } from '@/lib/assistant-copy';

class Known extends Error {}

export default function QuoteForm({ locale }: { locale: Locale }) {
  const t = quoteCopy[locale];
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [saved, setSaved] = useState('');
  const [files, setFiles] = useState<File[]>([]), [uploaded, setUploaded] = useState<string[]>([]), [draft, setDraft] = useState(''), [existingFiles,setExistingFiles] = useState<string[]>([]);
  const [initialService,setInitialService] = useState(''), [description,setDescription] = useState('');
  useEffect(() => {
    const selected = new URLSearchParams(window.location.search).get('service') || '';
    if (isService(selected)) setInitialService(selected);
    fetch('/api/workflow').then(async response => {
      if (!response.ok) return;
      const flow = await response.json() as {brief?:{description:string;service:string;finish:string}};
      const brief=flow.brief; if (brief) { setDescription(current => current || [brief.description,brief.finish ? t.finish+': '+(assistantCopy[locale].finishes[brief.finish] || brief.finish) : ''].filter(Boolean).join('\n\n')); if (!isService(selected)) setInitialService(serviceSlugs.find(slug => services[slug].en.name === brief.service) || ''); }
    }).catch(() => {});
  fetch('/api/conversation').then(async response=>{if(response.ok){const result=await response.json() as {files:{name:string}[]};setExistingFiles(result.files.map(file=>file.name));}}).catch(()=>{});
  }, [locale, t]);
  async function api(path: string, body: unknown) {
    const response = await fetch('/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const result = await response.json() as {error?:string;code:string}; if (!response.ok) throw new Error(result.error || 'Unable to save. Please try again.'); return result;
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      if (!String(data.get('email') || '').trim() && !String(data.get('phone') || '').trim()) throw new Known(t.needContact);
      if(files.length+existingFiles.length>10) throw new Known(t.tooMany);
      if(files.some(file=>file.size>10*1024*1024 || file.size===0)) throw new Known(t.tooLarge);
      await api('session', {});
      const completed = [...uploaded];
      for (const file of files) {
        const identity = `${file.name}:${file.size}:${file.lastModified}`;
        if (completed.includes(identity)) continue;
        const body = new FormData(); body.append('file', file);
        const response = await fetch('/api/upload', { method: 'POST', body });
        const result = await response.json() as {error?:string;code:string}; if (!response.ok) throw new Error(result.error || 'Unable to save. Please try again.');
        completed.push(identity); setUploaded([...completed]);
      }
      const query = new URLSearchParams(window.location.search);
      let attribution: {source?:string;campaign?:string} = {}; try { attribution = JSON.parse(sessionStorage.getItem('mib_campaign') || '{}'); } catch { /* Optional attribution. */ }
      // Organisation and location travel inside the description, so the stored enquiry keeps one shape.
      const extra = [['organisation', t.organisation], ['location', t.location]].flatMap(([key, label]) => { const value = String(data.get(key) || '').trim(); return value ? [`${label}: ${value}`] : []; });
      const details = [String(data.get('description')).trim(), ...extra].join('\n');
      const payload = { service: data.get('service'), name: data.get('name'), email: data.get('email'), phone: data.get('phone'), description: details, deadline: data.get('deadline'), consent: data.get('consent') === 'on', source: query.get('utm_source')?.slice(0, 160) || attribution.source || 'website', campaign: query.get('utm_campaign')?.slice(0, 160) || attribution.campaign || '' };
      const result = await api('quote', payload);
      setDraft([`${t.hello} ${result.code}.`, isService(String(payload.service)) ? services[payload.service as keyof typeof services][locale].name : '', payload.description, payload.deadline ? `${t.deadline}: ${payload.deadline}` : '', payload.name, payload.email || payload.phone].filter(Boolean).join('\n'));
      setSaved(result.code);
    } catch (e) { setError(e instanceof Known || locale === 'en' ? (e as Error).message : t.failed); } finally { setBusy(false); }
  }
  if (saved) return <section className="quote-form quote-success" role="status" tabIndex={-1} ref={el => { el?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'start' }); }}><h2>{t.savedTitle}</h2><p>{t.savedText}</p><p className="quote-code">{t.reference}: <strong>{saved}</strong></p><a className="button" target="_blank" rel="noopener noreferrer" href={whatsapp + '?text=' + encodeURIComponent(draft)}>{t.whatsapp}</a><p><a href={homePath(locale)}>{t.home}</a></p></section>;
  return <form className="quote-form" onSubmit={submit}>
    <label>{t.service}<select name="service" required value={initialService} onChange={e => setInitialService(e.target.value)}><option value="">{t.choose}</option>{serviceSlugs.map(slug => <option key={slug} value={slug}>{services[slug][locale].name}</option>)}</select></label>
    <label>{t.describe}<textarea value={description} onChange={e => setDescription(e.target.value)} name="description" rows={6} required maxLength={3700} placeholder={t.example} /></label>
    <div className="quote-fields">
      <label>{t.name}<input name="name" autoComplete="name" maxLength={120} required /></label>
      <label>{t.organisation} <em>{t.optional}</em><input name="organisation" autoComplete="organization" maxLength={120} /></label>
      <label>{t.email}<input name="email" type="email" maxLength={254} autoComplete="email" aria-describedby="contact-note" /></label>
      <label>{t.phone}<input name="phone" type="tel" maxLength={60} autoComplete="tel" aria-describedby="contact-note" /></label>
      <p className="quote-note" id="contact-note">{t.contactNote}</p>
      <label>{t.location} <em>{t.optional}</em><input name="location" maxLength={120} placeholder={t.locationExample} /></label>
      <label>{t.deadline} <em>{t.optional}</em><input name="deadline" maxLength={100} placeholder={t.deadlineExample} /></label>
    </div>
    {existingFiles.length > 0 && <p className="quote-note">{t.attached}: {existingFiles.join(', ')}</p>}
    <label>{t.files} <em>{t.optional}</em><input type="file" accept=".jpg,.jpeg,.png,.pdf,.stl,.obj" multiple disabled={busy} onChange={e => { setFiles(Array.from(e.target.files || [])); setError(''); }} /><small>{t.fileNote}</small></label>
    <label className="consent"><input name="consent" type="checkbox" required /><span>{t.consent} <a href="#privacy">{t.privacy}</a></span></label>
    {error && <p className="chat-error" role="alert">{error}</p>}
    <button className="button" type="submit" disabled={busy}>{busy ? t.sending : t.send}</button>
    <p className="quote-note">{t.noObligation}</p>
  </form>;
}
