'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { serviceContent, serviceSlugs, type Locale } from '@/lib/services';

export default function QuoteForm({ locale = 'en' }: { locale?: Locale }) {
  const nl = locale === 'nl';
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [saved, setSaved] = useState('');
  const [files, setFiles] = useState<File[]>([]), [uploaded, setUploaded] = useState<string[]>([]), [draft, setDraft] = useState(''), [existingFiles,setExistingFiles] = useState<string[]>([]);
  const [initialService,setInitialService] = useState(''), [description,setDescription] = useState('');
  useEffect(() => {
    const selected = new URLSearchParams(window.location.search).get('service') || '';
    setInitialService(selected);
    fetch('/api/workflow').then(async response => {
      if (!response.ok) return;
      const flow = await response.json() as {brief?:{description:string;service:string;finish:string}};
      const brief=flow.brief; if (brief) { setDescription(current => current || [brief.description,brief.finish ? 'Finishing: '+brief.finish : ''].filter(Boolean).join('\n\n')); if (!selected) { const index = serviceContent.en.findIndex(item => item.name === brief.service); if (index >= 0) setInitialService(serviceSlugs[index]); } }
    }).catch(() => {});
  fetch('/api/conversation').then(async response=>{if(response.ok){const result=await response.json() as {files:{name:string}[]};setExistingFiles(result.files.map(file=>file.name));}}).catch(()=>{});
  }, []);
  async function api(path: string, body: unknown) {
    const response = await fetch('/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const result = await response.json() as {error?:string;code:string}; if (!response.ok) throw new Error(result.error || 'Unable to save. Please try again.'); return result;
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      if (!String(data.get('email') || '').trim() && !String(data.get('phone') || '').trim()) throw new Error(nl ? 'Vul je e-mailadres of telefoonnummer in.' : 'Enter your email or phone number.');
      if(files.length+existingFiles.length>10) throw new Error(nl ? 'Maximaal 10 bestanden per project.' : 'Maximum 10 files per project.');
      if(files.some(file=>file.size>10*1024*1024 || file.size===0)) throw new Error(nl ? 'Bestanden moeten tussen 1 byte en 10 MB groot zijn.' : 'Each file must be between 1 byte and 10 MB.');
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
      const payload = { service: data.get('service'), name: data.get('name'), email: data.get('email'), phone: data.get('phone'), description: data.get('description'), deadline: data.get('deadline'), consent: data.get('consent') === 'on', source: query.get('utm_source')?.slice(0, 160) || attribution.source || 'website', campaign: query.get('utm_campaign')?.slice(0, 160) || attribution.campaign || '' };
      const result = await api('quote', payload);
      setDraft(`Hi Dries, my project reference is ${result.code}.\nService: ${payload.service}\n${payload.description}\nDeadline: ${payload.deadline || 'To discuss'}\n${payload.name}\n${payload.email || payload.phone}`);
      setSaved(result.code);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  if (saved) return <div className="quote-form"><section className="quote-success" role="status"><p className="eyebrow">{saved}</p><h2>{nl ? 'Je aanvraag is opgeslagen.' : 'Your quote request is saved.'}</h2><p>{nl ? 'Dries kan je aanvraag en bestanden in de privéstudio bekijken. Wil je hem meteen bereiken? Open WhatsApp en verstuur je bericht daar. Je aanvraag is nog geen prijsopgave of productiebevestiging.' : 'Dries can review your request and files in the private studio. To reach him directly, open WhatsApp and press Send there. This request does not confirm a price or production slot.'}</p><a className="dark-button" target="_blank" rel="noopener noreferrer" href={'https://wa.me/32472276809?text=' + encodeURIComponent(draft)}>{nl ? 'Praat met Dries op WhatsApp' : 'Talk to Dries on WhatsApp'} ↗</a><p><a href="/">{nl ? 'Terug naar de website' : 'Back to the website'}</a></p></section></div>;
  return <form className="quote-form" onSubmit={submit}>
    <label>{nl ? 'Welke dienst heb je nodig?' : 'Which service do you need?'}<select name="service" required value={initialService} onChange={e=>setInitialService(e.target.value)}><option value="">{nl ? 'Kies een dienst' : 'Choose a service'}</option>{serviceSlugs.map((slug, i) => <option key={slug} value={slug}>{serviceContent[locale][i].name}</option>)}</select></label>
    <div className="quote-fields"><label>{nl ? 'Je naam' : 'Your name'}<input name="name" autoComplete="name" maxLength={120} required /></label><label>{nl ? 'Gewenste deadline (optioneel)' : 'Target deadline (optional)'}<input name="deadline" maxLength={100} placeholder={nl ? 'Bijvoorbeeld oktober of nog flexibel' : 'For example October, or flexible'} /></label><label>{nl ? 'E-mailadres' : 'Email address'}<input name="email" type="email" maxLength={254} autoComplete="email" /></label><label>{nl ? 'Telefoonnummer' : 'Phone number'}<input name="phone" type="tel" maxLength={60} autoComplete="tel" /></label></div>
    <p className="quote-note">{nl ? 'Vul minstens een e-mailadres of telefoonnummer in zodat Dries je kan antwoorden.' : 'Provide at least an email address or phone number so Dries can reply.'}</p>
    <label style={{ margin: '25px 0' }}>{nl ? 'Beschrijf je project' : 'Describe your project'}<textarea value={description} onChange={e=>setDescription(e.target.value)} name="description" rows={6} required maxLength={4000} placeholder={nl ? 'Wat wil je maken? Vermeld maten, aantal, materiaal, afwerking en projectlocatie als je die weet.' : 'What would you like to make? Include dimensions, quantity, material, finishing and project location if known.'} /></label>
    {existingFiles.length>0&&<p className="quote-note">{nl?'Al aan dit project gekoppeld: ':'Already attached to this project: '}{existingFiles.join(', ')}</p>}
    <label>{nl ? 'Referentiebestanden (optioneel)' : 'Reference files (optional)'}<input type="file" accept=".jpg,.jpeg,.png,.pdf,.stl,.obj" multiple disabled={busy} onChange={e => { setFiles(Array.from(e.target.files || [])); setError(''); }} /><small>JPG, PNG, PDF, STL, OBJ · 10 MB/{nl ? 'bestand' : 'file'} · {nl ? 'maximaal 10 bestanden, inclusief eerder gedeelde bestanden' : 'up to 10 files, including files already shared'}</small></label>
    <label className="consent"><input name="consent" type="checkbox" required /><span>{nl ? 'Ik ga akkoord dat Dries mijn contactgegevens, aanvraag en bestanden gebruikt om dit project te bespreken. Aanvragen blijven bewaard voor opvolging; ik kan om verwijdering vragen.' : 'I agree that Dries may use my contact details, brief and files to discuss this project. Requests are retained for follow-up; I can ask for deletion.'} <a href="/#privacy">Privacy</a></span></label>
    {error && <p className="chat-error" role="alert">{error}</p>}
    <button className="dark-button" disabled={busy}>{busy ? (nl ? 'Aanvraag opslaan…' : 'Saving request…') : (nl ? 'Verstuur offerteaanvraag' : 'Submit quote request')} ↗</button>
    <p className="quote-note" style={{ marginTop: 20 }}>{nl ? 'Geen automatische e-mailmelding. Je aanvraag komt in de privéstudio; WhatsApp is beschikbaar na het versturen.' : 'No automatic email notification is sent. Your request goes to the private studio; WhatsApp is available after submission.'}</p>
  </form>;
}
