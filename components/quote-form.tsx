'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import type { ServiceName } from '@/lib/copy';
import { isSource, type Locale } from '@/lib/languages';
import { homePath, isService, pathIn, whatsapp } from '@/lib/paths';
import { privacyPaths } from '@/lib/privacy';
import { hasProject, keepProject } from '@/lib/project';
import type { QuoteCopy } from '@/lib/quote-copy';

/** An error with a text that the visitor can read and use. */
class Known extends Error {}

/** The server accepts 4000 characters; organisation, location and budget travel along in the same text. */
const room = 3500;

type Props = { locale: Locale; t: QuoteCopy; finishes: Record<string, string>; services: ServiceName[]; /** In a language that Dries reads. */ labels: Pick<QuoteCopy, 'organisation' | 'location' | 'budget' | 'finish' | 'briefingList'> };

export default function QuoteForm({ locale, t, finishes, services, labels }: Props) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [saved, setSaved] = useState('');
  const [files, setFiles] = useState<File[]>([]), [uploaded, setUploaded] = useState<string[]>([]), [draft, setDraft] = useState(''), [existingFiles,setExistingFiles] = useState<string[]>([]);
  const [initialService,setInitialService] = useState(''), [description,setDescription] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  // The finish is filled in for the visitor in their language; Dries receives that line in English.
  const finishLine = useRef<[shown: string, stored: string]>(['', '']);
  const opened = useRef(0);
  useEffect(() => { opened.current = performance.now(); }, []);
  useEffect(() => {
    const selected = new URLSearchParams(window.location.search).get('service') || '';
    if (isService(selected)) setInitialService(selected);
    if (!hasProject()) return;
    fetch('/api/workflow').then(async response => {
      if (!response.ok) return;
      const flow = await response.json() as {brief?:{description:string;service:string;finish:string}};
      const brief=flow.brief; if (brief) { const shown=brief.finish ? t.finish+': '+(finishes[brief.finish] || brief.finish) : ''; finishLine.current=[shown,isSource(locale) ? shown : labels.finish+': '+brief.finish]; setDescription(current => current || [brief.description.slice(0,room-shown.length-2),shown].filter(Boolean).join('\n\n')); if (!isService(selected)) setInitialService(services.find(s => s.stored === brief.service)?.slug || ''); }
    }).catch(() => {});
  fetch('/api/conversation').then(async response=>{if(response.ok){const result=await response.json() as {files:{name:string}[]};setExistingFiles(result.files.map(file=>file.name));}}).catch(()=>{});
  }, [locale, t, finishes, services, labels.finish]);
  async function post(path: string, init: RequestInit) {
    const response = await fetch('/api/' + path, { method: 'POST', ...init });
    const result = await response.json().catch(() => ({})) as {error?:string;code:string};
    // The server answers in English. Anything else, such as no connection, gets the general text.
    if (!response.ok) throw locale === 'en' && result.error ? new Known(result.error) : new Error('Not saved'); return result;
  }
  const api = (path: string, body: unknown) => post(path, { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  function fillList() {
    const list = t.briefingList.split('\n').map((question) => question + ' ').join('\n'), end = list.indexOf('\n');
    flushSync(() => setDescription(list)); box.current!.focus(); box.current!.setSelectionRange(end, end);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setDraft(''); setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      if (!String(data.get('email') || '').trim() && !String(data.get('phone') || '').trim()) throw new Known(t.needContact);
      if(files.length+existingFiles.length>10) throw new Known(t.tooMany);
      if(files.some(file=>file.size>10*1024*1024 || file.size===0)) throw new Known(t.tooLarge);
      // The briefing list: lines left open are dropped, and Dries gets the labels in a language he reads.
      const asked = t.briefingList.split('\n'), stored = labels.briefingList.split('\n');
      const written = description.replace(...finishLine.current).split('\n').filter((line) => !asked.includes(line.trim())).map((line) => { const i = asked.findIndex((q) => line.startsWith(q)); return i < 0 ? line : stored[i] + line.slice(asked[i].length); }).join('\n').trim();
      if (!written) { box.current?.focus(); throw new Known(t.describe); }
      const query = new URLSearchParams(window.location.search);
      let attribution: {source?:string;campaign?:string} = {}; try { attribution = JSON.parse(sessionStorage.getItem('mib_campaign') || '{}'); } catch { /* Optional attribution. */ }
      // Organisation, location and budget travel inside the description, so the stored enquiry keeps one shape.
      const extra = [['organisation', labels.organisation], ['location', labels.location], ['budget', labels.budget]].flatMap(([key, label]) => { const value = String(data.get(key) || '').trim(); return value ? [`${label}: ${value}`] : []; });
      const details = [written, ...extra].join('\n');
      const payload = { service: data.get('service'), name: data.get('name'), email: data.get('email'), phone: data.get('phone'), description: details, deadline: data.get('deadline'), consent: data.get('consent') === 'on', source: query.get('utm_source')?.slice(0, 160) || attribution.source || 'website', campaign: query.get('utm_campaign')?.slice(0, 160) || attribution.campaign || '', trap: data.get('trap'), elapsed: performance.now() - opened.current };
      const message = (code?: string) => setDraft([code && `${t.hello} ${code}.`, services.find(s => s.slug === payload.service)?.name, payload.description, payload.deadline ? `${t.deadline}: ${payload.deadline}` : '', payload.name, payload.email || payload.phone].filter(Boolean).join('\n'));
      message();
      const { conversation } = await api('session', {}) as unknown as { conversation: { code: string } }; keepProject();
      message(conversation.code);
      // The request first: if a file then fails, Dries still has the request.
      const result = await api('quote', payload), completed = [...uploaded];
      for (const file of files) {
        const identity = `${file.name}:${file.size}:${file.lastModified}`;
        if (completed.includes(identity)) continue;
        const body = new FormData(); body.append('file', file);
        await post('upload', { body });
        completed.push(identity); setUploaded([...completed]);
      }
      setSaved(result.code);
    } catch (e) { setError(e instanceof Known ? e.message : t.failed); } finally { setBusy(false); }
  }
  if (saved) return <section className="quote-form quote-success" role="status" tabIndex={-1} ref={el => { el?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'start' }); }}><h2>{t.savedTitle}</h2><p>{t.savedText}</p><p className="quote-code">{t.reference}: <strong>{saved}</strong></p><a className="button" target="_blank" rel="noopener noreferrer" href={whatsapp + '?text=' + encodeURIComponent(draft)}>{t.whatsapp}</a><p><a href={homePath(locale)}>{t.home}</a></p></section>;
  return <form className="quote-form" onSubmit={submit}>
    <label>{t.service}<select name="service" required value={initialService} onChange={e => setInitialService(e.target.value)}><option value="">{t.choose}</option>{services.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}</select></label>
    <div><label>{t.describe}<textarea ref={box} value={description} onChange={e => setDescription(e.target.value)} name="description" rows={Math.min(12, Math.max(6, description.split('\n').length))} required maxLength={room} placeholder={t.example} /></label>
      {!description.trim() && <button className="quote-list" type="button" onClick={fillList}>{t.briefing}</button>}</div>
    <div className="quote-fields">
      <label>{t.name}<input name="name" autoComplete="name" maxLength={120} required /></label>
      <label>{t.organisation} <em>{t.optional}</em><input name="organisation" autoComplete="organization" maxLength={120} /></label>
      <label>{t.email}<input name="email" type="email" maxLength={254} autoComplete="email" aria-describedby="contact-note" /></label>
      <label>{t.phone}<input name="phone" type="tel" maxLength={60} autoComplete="tel" aria-describedby="contact-note" /></label>
      <p className="quote-note" id="contact-note">{t.contactNote}</p>
    </div>
    {existingFiles.length > 0 && <p className="quote-note">{t.attached}: {existingFiles.join(', ')}</p>}
    {/* What Dries can also ask later stays folded away, so the form opens as five short questions. The fields travel along whether it is open or not. */}
    <details className="quote-more"><summary><span>{t.location}, {t.deadline}, {t.budget}, {t.files} <em>{t.optional}</em></span></summary>
      <div className="quote-fields">
        <label>{t.location}<input name="location" maxLength={120} placeholder={t.locationExample} /></label>
        <label>{t.deadline}<input name="deadline" maxLength={100} placeholder={t.deadlineExample} /></label>
        <label className="quote-wide">{t.budget}<input name="budget" maxLength={80} placeholder={t.budgetExample} /></label>
      </div>
      <label>{t.files}<input type="file" accept=".jpg,.jpeg,.png,.pdf,.stl,.obj" multiple disabled={busy} onChange={e => { setFiles(Array.from(e.target.files || [])); setError(''); }} /><small>{t.fileNote}</small></label>
    </details>
    <label className="consent"><input name="consent" type="checkbox" required /><span>{t.consent} <a href={pathIn(privacyPaths, locale)} target="_blank">{t.privacy}</a></span></label>
    {/* People never see this field; programs that fill in everything do. */}
    <div hidden><input name="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" /></div>
    {error && <p className="chat-error" role="alert">{error}{draft && <> <a target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }} href={whatsapp + '?text=' + encodeURIComponent(draft)}>WhatsApp</a></>}</p>}
    <button className="button" type="submit" disabled={busy}>{busy ? t.sending : t.send}</button>
    <p className="quote-note">{t.noObligation}</p>
  </form>;
}
