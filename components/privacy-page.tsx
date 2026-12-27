import SiteFooter from './site-footer';
import SiteHeader from './site-header';
import { headerCopy } from '@/lib/copy';
import { isSource, type Locale, type SourceLocale } from '@/lib/languages';
import { phone, whatsapp } from '@/lib/paths';
import { privacyPaths } from '@/lib/privacy';
import { pageMeta } from '@/lib/seo';
import '@/app/privacy.css';

/** What the code really does (lib/server). Change one, then read the other. Text between [ ] is a gap that only Dries can fill in; it shows in yellow. */
type Text = { title: string; description: string; updated: string; blocks: [title: string, ...paragraphs: string[]][]; contact: string };
const text: Record<SourceLocale, Text> = {
  nl: {
    title: 'Privacy', description: 'Welke gegevens de website van MAKE IT BIG bewaart, waarom, hoe lang, en hoe je ze laat aanpassen of verwijderen.', updated: 'Laatst aangepast op 27 december 2026', contact: 'Stuur Dries een bericht via WhatsApp of bel hem:',
    blocks: [
      ['Wie is verantwoordelijk?', 'MAKE IT BIG, Ter Stratenweg 29, 2520 Ranst, België.', '[Nog in te vullen door Dries: officiële naam van de onderneming, ondernemings- of btw-nummer, maatschappelijke zetel als die ergens anders is, e-mailadres voor privacyvragen]'],
      ['Wat bewaren we?', 'Bij een offerteaanvraag: je naam, je e-mailadres of telefoonnummer, je beschrijving en alles wat je daarbij invult, je bestanden, en via welke link of campagne je kwam.', 'In de projectassistent: je antwoorden en bestanden. Boek je een afspraak, dan ook je naam, je e-mailadres en het tijdstip.', 'Om misbruik te beperken tellen we aanvragen per internetadres. We bewaren daarvoor een versleutelde code, niet het adres zelf.'],
      ['Waarom?', 'Om je aanvraag te beantwoorden en je project voor te bereiden. Dat zijn stappen die je zelf vraagt voor een mogelijke overeenkomst. De telling tegen misbruik doen we omdat we de website veilig willen houden, ons gerechtvaardigd belang. We verkopen niets door en sturen geen reclame.'],
      ['Hoe lang?', 'In je browser kun je 7 dagen verder met je project. Een project zonder aanvraag of afspraak wordt daarna automatisch verwijderd. Een project met alleen een afspraak blijft tot 7 dagen na die afspraak.', 'Een offerteaanvraag en de bestanden erbij blijven bewaard voor de opvolging tot je vraagt om ze te verwijderen. [Nog te beslissen door Dries: een maximumtermijn]', 'De telling per internetadres verdwijnt binnen twee dagen. Een reservekopie van de database kan nog tot 30 dagen na het verwijderen bestaan.'],
      ['Wie krijgt je gegevens te zien?', 'Dries. De website en de opslag draaien bij Cloudflare, dat ze voor ons verwerkt en technische gegevens van je bezoek ziet, zoals je internetadres. Cloudflare is een Amerikaans bedrijf en kan gegevens buiten de Europese Unie verwerken.', 'De WhatsApp-knop opent een bericht dat je zelf verstuurt. Vanaf dan gelden de voorwaarden van WhatsApp.'],
      ['Cookies', 'Er is één cookie, mib_session. Die komt er pas als je een project of aanvraag start, dient alleen om je project terug te vinden en vervalt na 7 dagen. Je browser onthoudt ook je taalkeuze, een onafgewerkte tekst en de campagne waarlangs je kwam, tot je het tabblad sluit. Dat je een project hebt, onthoudt hij tot je je websitegegevens wist. Er zijn geen advertentie- of statistiekcookies.'],
      ['Jouw rechten', 'Je mag je gegevens opvragen, laten verbeteren, laten verwijderen, meenemen, of bezwaar maken tegen het gebruik. Vermeld je projectcode (MIB-…) als je die hebt.', 'Niet tevreden met het antwoord? Je kunt klacht indienen bij de Gegevensbeschermingsautoriteit, Drukpersstraat 35, 1000 Brussel, gegevensbeschermingsautoriteit.be.'],
    ],
  },
  fr: {
    title: 'Confidentialité', description: 'Quelles données le site de MAKE IT BIG conserve, pourquoi, combien de temps, et comment les faire corriger ou supprimer.', updated: 'Dernière modification : 27 décembre 2026', contact: 'Écrivez à Dries sur WhatsApp ou appelez-le :',
    blocks: [
      ['Qui est responsable ?', 'MAKE IT BIG, Ter Stratenweg 29, 2520 Ranst, Belgique.', '[À compléter par Dries : nom officiel de l’entreprise, numéro d’entreprise ou de TVA, siège social s’il est différent, adresse e-mail pour les questions de confidentialité]'],
      ['Que conservons-nous ?', 'Pour une demande de devis : votre nom, votre e-mail ou votre numéro de téléphone, votre description et tout ce que vous y ajoutez, vos fichiers, et le lien ou la campagne qui vous a amené ici.', 'Dans l’assistant de projet : vos réponses et vos fichiers. Si vous réservez un rendez-vous, aussi votre nom, votre e-mail et l’heure choisie.', 'Pour limiter les abus, nous comptons les demandes par adresse internet. Nous conservons pour cela un code chiffré, pas l’adresse elle-même.'],
      ['Pourquoi ?', 'Pour répondre à votre demande et préparer votre projet. Ce sont des démarches que vous demandez vous-même avant un éventuel contrat. Le comptage contre les abus sert à protéger le site, ce qui est notre intérêt légitime. Nous ne vendons rien et n’envoyons pas de publicité.'],
      ['Combien de temps ?', 'Vous pouvez reprendre votre projet pendant 7 jours dans votre navigateur. Un projet sans demande ni rendez-vous est ensuite supprimé automatiquement. Un projet avec seulement un rendez-vous est conservé jusqu’à 7 jours après celui-ci.', 'Une demande de devis et ses fichiers sont conservés pour le suivi jusqu’à ce que vous demandiez leur suppression. [À décider par Dries : une durée maximale]', 'Le comptage par adresse internet disparaît en deux jours au plus. Une copie de sauvegarde de la base de données peut exister jusqu’à 30 jours après la suppression.'],
      ['Qui voit vos données ?', 'Dries. Le site et le stockage fonctionnent chez Cloudflare, qui les traite pour nous et voit des données techniques de votre visite, comme votre adresse internet. Cloudflare est une entreprise américaine et peut traiter des données hors de l’Union européenne.', 'Le bouton WhatsApp ouvre un message que vous envoyez vous-même. Les conditions de WhatsApp s’appliquent alors.'],
      ['Cookies', 'Il y a un seul cookie, mib_session. Il n’est placé que lorsque vous commencez un projet ou une demande, sert uniquement à retrouver votre projet et expire après 7 jours. Votre navigateur retient aussi votre langue, un texte inachevé et la campagne qui vous a amené ici, jusqu’à la fermeture de l’onglet. Il retient aussi que vous avez un projet, jusqu’à ce que vous effaciez les données du site. Il n’y a pas de cookies publicitaires ou statistiques.'],
      ['Vos droits', 'Vous pouvez demander vos données, les faire corriger ou supprimer, les emporter, ou vous opposer à leur utilisation. Indiquez votre code de projet (MIB-…) si vous l’avez.', 'La réponse ne vous satisfait pas ? Vous pouvez introduire une plainte auprès de l’Autorité de protection des données, rue de la Presse 35, 1000 Bruxelles, autoriteprotectiondonnees.be.'],
    ],
  },
  en: {
    title: 'Privacy', description: 'Which details the MAKE IT BIG website keeps, why, for how long, and how to have them corrected or removed.', updated: 'Last changed on 27 December 2026', contact: 'Message Dries on WhatsApp or call him:',
    blocks: [
      ['Who is responsible?', 'MAKE IT BIG, Ter Stratenweg 29, 2520 Ranst, Belgium.', '[To be filled in by Dries: official name of the business, company or VAT number, registered office if it is elsewhere, email address for privacy questions]'],
      ['What do we keep?', 'For a quote request: your name, your email address or phone number, your description and everything you add to it, your files, and the link or campaign that brought you here.', 'In the project assistant: your answers and files. If you book an appointment, also your name, email address and the time.', 'To limit abuse we count requests per internet address. For that we keep a scrambled code, not the address itself.'],
      ['Why?', 'To answer your request and prepare your project. These are steps you ask for yourself before a possible contract. We count requests to keep the website safe, which is our legitimate interest. We sell nothing on and send no advertising.'],
      ['For how long?', 'You can continue your project in your browser for 7 days. A project without a request or appointment is then removed automatically. A project with only an appointment stays until 7 days after that appointment.', 'A quote request and its files are kept for follow-up until you ask us to remove them. [To be decided by Dries: a maximum period]', 'The count per internet address disappears within two days. A backup of the database can exist for up to 30 days after removal.'],
      ['Who sees your details?', 'Dries. The website and its storage run at Cloudflare, which processes them for us and sees technical details of your visit, such as your internet address. Cloudflare is an American company and may process data outside the European Union.', 'The WhatsApp button opens a message that you send yourself. From then on the terms of WhatsApp apply.'],
      ['Cookies', 'There is one cookie, mib_session. It is only set when you start a project or request, only serves to find your project again and expires after 7 days. Your browser also remembers your language, an unfinished text and the campaign that brought you here, until you close the tab. It remembers that you have a project until you clear your site data. There are no advertising or statistics cookies.'],
      ['Your rights', 'You may ask for your details, have them corrected or removed, take them with you, or object to their use. Mention your project code (MIB-…) if you have it.', 'Not happy with the answer? You can complain to the Belgian Data Protection Authority, Rue de la Presse 35, 1000 Brussels, dataprotectionauthority.be.'],
    ],
  },
};

const textOf = (l: Locale) => text[isSource(l) ? l : 'en'];
export const privacyMeta = (l: Locale) => pageMeta(l, privacyPaths, `${textOf(l).title} | MAKE IT BIG`, textOf(l).description);
const withGaps = (p: string) => p.split(/(\[[^\]]+\])/).map((part, i) => (part.startsWith('[') ? <mark key={i}>{part}</mark> : part));

export default function PrivacyPage({ locale }: { locale: Locale }) {
  const t = textOf(locale);
  return <><SiteHeader locale={locale} paths={privacyPaths} t={headerCopy(locale)} /><main id="content" className="privacy-page" {...(!isSource(locale) && { lang: 'en', dir: 'ltr' })}>
    <h1>{t.title}</h1>
    {t.blocks.map(([title, ...paragraphs]) => <section key={title}><h2>{title}</h2>{paragraphs.map((p) => <p key={p}>{withGaps(p)}</p>)}</section>)}
    <p>{t.contact} <a href={whatsapp}>WhatsApp</a>, <a href={'tel:' + phone}>+32 472 27 68 09</a>.</p>
    <p><small>{t.updated}</small></p>
  </main><SiteFooter locale={locale} paths={privacyPaths} /></>;
}
