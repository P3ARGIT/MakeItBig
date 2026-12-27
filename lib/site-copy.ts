import type { Locale, SourceLocale } from './languages';

const nl = {
  lang: 'Nederlands', skip: 'Naar de inhoud', menu: 'Menu', close: 'Sluiten', home: 'Make It Big, home', languages: 'Taal',
  nav: { services: 'Diensten', sectors: 'Sectoren', process: 'Werkwijze', contact: 'Contact' }, quote: 'Offerte aanvragen',
  seoTitle: 'Reuzensculpturen laten maken voor merken | MAKE IT BIG',
  seoDescription: 'Reuzensculpturen, winkelinstallaties en bewegende objecten voor merken en bureaus. Van 3D-model tot bouw en plaatsing. Studio bij Antwerpen, hele Benelux.',
  heroTitle: 'The future of marketing.', heroText: 'Jij hebt het concept. Wij bouwen het groot.', heroAlt: '3D-render van een muur vol reusachtige ogen in verschillende kleuren, allemaal gericht op één bezoeker',
  insideTitle: 'Kunst vanbuiten. Engineering vanbinnen.', insideAlt: '3D-render van een reuzenhoofd waarvan het gezicht openschuift, met cilinders en licht binnenin',
  armTitle: 'Raak het aan. Het antwoordt.', armLine: 'Wij bouwen het. En wij programmeren het.', armLabel: 'Arm met lampen en luidsprekers. Speel erop met de pijltjestoetsen.', soundOn: 'Geluid aan', soundOff: 'Geluid uit', armAlt: '3D-render van een reusachtige witte octopusarm die over één kleine bezoeker krult; de zuignappen zijn oranje lampen rond luidsprekers',
  more: 'Meer info', start: 'Start je project',
  viewerStages: { points: 'Scan', mesh: 'Mesh', cad: 'Engineering', final: 'Klaar' },
  viewerLabel: '3D-model van een hoofd. Gebruik de pijltjestoetsen om het te draaien.', viewerStage: 'Fase', viewerFail: 'Je browser kan dit 3D-model niet tonen.',
  processTitle: 'Schets. Model. Bouw. Opening.',
  technicalTitle: 'Ook technisch.', technicalAlt: '3D-render van een glanzende turborotor van dichtbij, met een oranje neuskegel',
  faqTitle: 'Vragen',
  faq: [['Wat kost het?', 'Dat hangt af van grootte, vorm, materiaal en afwerking. Deel je idee en je krijgt een prijs op maat. Een aanvraag verplicht je tot niets.'], ['Wanneer betrek ik jullie?', 'Zo vroeg mogelijk, liefst terwijl het winkelplan nog kan veranderen. Geef je openingsdatum mee, dan toetsen we of die haalbaar is.'], ['Ik heb alleen een idee. Genoeg?', 'Ja. Een paar zinnen en een ruwe maat volstaan.'], ['Blijft mijn idee vertrouwelijk?', 'Bestanden die je hier uploadt zijn niet openbaar en worden alleen gebruikt om je aanvraag te bekijken. Wil je eerst een geheimhoudingsovereenkomst, vraag die dan vóór je iets deelt.']],
  contactTitle: 'Wat maken we groot?', contactText: 'Vanuit Ranst bij Antwerpen, voor de hele Benelux.', whatsapp: 'WhatsApp Dries', address: 'Ter Stratenweg 29\n2520 Ranst, België',
  visualsNote: 'De beelden op deze site zijn eigen 3D-visualisaties ter illustratie, geen klantprojecten.',
  service: { uses: 'Waarvoor', gets: 'Wat je krijgt', about: 'Over deze dienst', bring: 'Wat heb ik nodig om te starten?', choices: 'Materiaal en keuzes', related: 'Past hierbij', cta: 'Bespreek je project', next: 'Wat maken we groot?' },
  sector: { services: 'Diensten' },
  quotePage: { seo: 'Offerte voor een sculptuur of installatie | MAKE IT BIG', description: 'Een paar zinnen en een ruwe maat volstaan. Vraag vrijblijvend een offerte aan voor een sculptuur, winkelinstallatie, prototype of CNC-werk.', title: 'Vertel ons je idee.' },
  notFound: ['Deze pagina bestaat niet.', 'Terug naar home'],
  privacyTitle: 'Privacy en je projectgegevens',
  privacy: 'Je briefing en bestanden worden privé bewaard zodat Dries ze kan bekijken. In deze browser blijven ze 7 dagen beschikbaar. Offerteaanvragen en de bijbehorende bestanden bewaren we voor de opvolging tot je vraagt om ze te verwijderen. Geboekte projecten worden bewaard tot 7 dagen na de afspraak en daarna opgeruimd. Een noodzakelijke sessiecookie zorgt dat je na het herladen verder kunt. De projectassistent stuurt je tekst niet naar een AI-dienst. Een boeking reserveert 30 minuten in Belgische tijd en deelt je naam, e-mailadres en briefing met Dries. Er wordt geen automatische uitnodiging verstuurd. De WhatsApp-link opent je briefing als concept dat je zelf verstuurt. Wil je je gegevens laten verwijderen? Neem contact op met Dries via WhatsApp en vermeld je projectcode.',
};
export type SiteCopy = typeof nl;
/** What the controls of the arm need in the browser. */
export type ArmCopy = Pick<SiteCopy, 'armLabel' | 'soundOn' | 'soundOff'>;
/** What the header needs in the browser. */
export type HeaderCopy = Pick<SiteCopy, 'skip' | 'menu' | 'close' | 'home' | 'languages' | 'nav' | 'quote'> & { quoteShort: string };
/** `quote` as one word, for the button on a phone. */
export const quoteShort: Record<Locale, string> = {
  nl: 'Offerte', fr: 'Devis', en: 'Quote', de: 'Angebot', es: 'Presupuesto', pt: 'Orçamento', it: 'Preventivo', ro: 'Ofertă', sv: 'Offert', da: 'Tilbud', nb: 'Tilbud', fi: 'Tarjous',
  pl: 'Wycena', cs: 'Nabídka', hu: 'Ajánlat', el: 'Προσφορά', tr: 'Teklif', ru: 'Смета', uk: 'Ціна', he: 'הצעת מחיר', ar: 'عرض سعر', hi: 'कोटेशन',
  id: 'Penawaran', ms: 'Sebut harga', vi: 'Báo giá', th: 'ใบเสนอราคา', ja: '見積もり', ko: '견적', 'zh-Hans': '报价', 'zh-Hant': '報價',
};
export type ViewerCopy = Pick<SiteCopy, 'processTitle' | 'viewerStages' | 'viewerLabel' | 'viewerStage' | 'viewerFail'>;

const fr: SiteCopy = {
  lang: 'Français', skip: 'Aller au contenu', menu: 'Menu', close: 'Fermer', home: 'Make It Big, accueil', languages: 'Langue',
  nav: { services: 'Services', sectors: 'Secteurs', process: 'Méthode', contact: 'Contact' }, quote: 'Demander un devis',
  seoTitle: 'Fabricant de sculptures géantes pour marques | MAKE IT BIG',
  seoDescription: 'Sculptures géantes, installations pour boutiques et objets animés pour marques et agences. Du modèle 3D à la pose. Studio près d’Anvers, tout le Benelux.',
  heroTitle: 'The future of marketing.', heroText: 'Vous avez le concept. Nous le construisons en grand.', heroAlt: 'Rendu 3D d’un mur d’yeux géants de différentes couleurs, tous tournés vers un seul visiteur',
  insideTitle: 'Dehors, l’art. Dedans, la technique.', insideAlt: 'Rendu 3D d’une tête géante dont le visage s’ouvre sur des vérins et de la lumière',
  armTitle: 'Touchez-la. Elle répond.', armLine: 'Nous la construisons. Et nous la programmons.', armLabel: 'Bras avec lampes et haut-parleurs. Jouez avec les flèches du clavier.', soundOn: 'Son activé', soundOff: 'Son coupé', armAlt: 'Rendu 3D d’un bras de pieuvre blanc géant qui s’enroule au-dessus d’un petit visiteur ; ses ventouses sont des lampes orange autour de haut-parleurs',
  more: 'En savoir plus', start: 'Démarrer votre projet',
  viewerStages: { points: 'Scan', mesh: 'Maillage', cad: 'Ingénierie', final: 'Terminé' },
  viewerLabel: 'Modèle 3D d’une tête. Utilisez les flèches du clavier pour la tourner.', viewerStage: 'Étape', viewerFail: 'Votre navigateur ne peut pas afficher ce modèle 3D.',
  processTitle: 'Croquis. Modèle. Fabrication. Inauguration.',
  technicalTitle: 'La technique aussi.', technicalAlt: 'Rendu 3D rapproché d’un rotor de turbo brillant avec une ogive orange',
  faqTitle: 'Questions',
  faq: [['Combien cela coûte-t-il ?', 'Cela dépend de la taille, de la forme, de la matière et de la finition. Partagez votre idée et vous recevez un devis adapté à votre projet. Une demande ne vous engage à rien.'], ['Quand faire appel à vous ?', 'Le plus tôt possible, de préférence tant que le projet peut encore évoluer. Donnez votre date d’ouverture ou d’événement et nous vérifions si elle est réaliste.'], ['Je n’ai qu’une idée. Est-ce assez ?', 'Oui. Quelques phrases et une taille approximative suffisent.'], ['Mon idée reste-t-elle confidentielle ?', 'Les fichiers envoyés ici ne sont pas publics et servent uniquement à étudier votre demande. Si vous souhaitez un accord de confidentialité, demandez-le avant tout partage.']],
  contactTitle: 'Et si on voyait grand ?', contactText: 'Depuis Ranst, près d’Anvers, pour tout le Benelux.', whatsapp: 'WhatsApp Dries', address: 'Ter Stratenweg 29\n2520 Ranst, Belgique',
  visualsNote: 'Les images de ce site sont nos propres visualisations 3D, à titre d’illustration. Ce ne sont pas des projets de clients.',
  service: { uses: 'Applications', gets: 'Ce que vous recevez', about: 'À propos de ce service', bring: 'Que faut-il pour commencer ?', choices: 'Matières et choix techniques', related: 'Services associés', cta: 'Parler de votre projet', next: 'Et si on voyait grand ?' },
  sector: { services: 'Services' },
  quotePage: { seo: 'Devis pour une sculpture ou une installation | MAKE IT BIG', description: 'Quelques phrases et une taille approximative suffisent. Devis sans engagement pour une sculpture, une installation, un prototype ou un usinage CNC.', title: 'Partagez votre idée.' },
  notFound: ['Cette page n’existe pas.', 'Retour à l’accueil'],
  privacyTitle: 'Confidentialité et données de projet',
  privacy: 'Votre projet et vos fichiers sont conservés en privé pour que Dries puisse les examiner. Ils restent accessibles 7 jours dans ce navigateur. Les demandes de devis et leurs fichiers sont conservés pour le suivi jusqu’à ce que vous demandiez leur suppression. Les projets avec rendez-vous sont conservés jusqu’à 7 jours après celui-ci, puis supprimés. Un cookie de session nécessaire vous permet de reprendre après un rechargement. L’assistant de projet n’envoie pas votre texte à un service d’IA. Une réservation bloque 30 minutes, heure belge, et communique votre nom, votre e-mail et votre projet à Dries. Aucune invitation automatique n’est envoyée. Le lien WhatsApp ouvre un brouillon que vous envoyez vous-même. Pour faire supprimer vos données, contactez Dries sur WhatsApp en indiquant votre code de projet.',
};

const en: SiteCopy = {
  lang: 'English', skip: 'Skip to content', menu: 'Menu', close: 'Close', home: 'Make It Big, home', languages: 'Language',
  nav: { services: 'Services', sectors: 'Sectors', process: 'Process', contact: 'Contact' }, quote: 'Request a quote',
  seoTitle: 'Giant custom sculptures for brands | MAKE IT BIG',
  seoDescription: 'Giant sculptures, retail installations and moving objects for brands and agencies. From 3D model to build and installation. Near Antwerp, for the Benelux.',
  heroTitle: 'The future of marketing.', heroText: 'You have the concept. We build it big.', heroAlt: '3D render of a wall of giant eyes in different colours, all looking at one visitor',
  insideTitle: 'Art outside. Engineering inside.', insideAlt: '3D render of a giant head whose face slides open to show actuators and light inside',
  armTitle: 'Touch it. It answers.', armLine: 'We build it. And we program it.', armLabel: 'Arm with lamps and loudspeakers. Use the arrow keys to play it.', soundOn: 'Sound on', soundOff: 'Sound off', armAlt: '3D render of a giant white octopus arm curling over one small visitor; its suckers are orange lamps around loudspeakers',
  more: 'Learn more', start: 'Start your project',
  viewerStages: { points: 'Scan', mesh: 'Mesh', cad: 'Engineering', final: 'Finished' },
  viewerLabel: '3D model of a head. Use the arrow keys to turn it.', viewerStage: 'Stage', viewerFail: 'Your browser cannot show this 3D model.',
  processTitle: 'Sketch. Model. Build. Opening.',
  technicalTitle: 'Technical, too.', technicalAlt: '3D render of a gleaming turbo rotor up close, with an orange nose cone',
  faqTitle: 'Questions',
  faq: [['What does it cost?', 'That depends on size, form, material and finish. Share your idea and you get a price for your project. A request commits you to nothing.'], ['When do I involve you?', 'As early as possible, preferably while the store plan can still change. Share your opening date and we check whether it is realistic.'], ['I only have an idea. Is that enough?', 'Yes. A few sentences and a rough size will do.'], ['Does my idea stay confidential?', 'Files you upload here are not public and are only used to review your request. If you want a non-disclosure agreement first, ask for it before you share anything.']],
  contactTitle: 'What are we making big?', contactText: 'From Ranst near Antwerp, for the whole Benelux.', whatsapp: 'WhatsApp Dries', address: 'Ter Stratenweg 29\n2520 Ranst, Belgium',
  visualsNote: 'The images on this site are our own 3D visualisations for illustration, not client projects.',
  service: { uses: 'What it is for', gets: 'What you get', about: 'About this service', bring: 'What do I need to start?', choices: 'Material and choices', related: 'Goes well with', cta: 'Discuss your project', next: 'What are we making big?' },
  sector: { services: 'Services' },
  quotePage: { seo: 'Quote for a sculpture or installation | MAKE IT BIG', description: 'A few sentences and a rough size will do. Request a quote without obligation for a sculpture, retail installation, prototype or CNC work.', title: 'Tell us your idea.' },
  notFound: ['This page does not exist.', 'Back to home'],
  privacyTitle: 'Privacy and your project data',
  privacy: 'Your brief and files are stored privately so Dries can review them. They stay available in this browser for 7 days. Quote requests and their files are kept for follow-up until you ask for deletion. Booked projects are kept until 7 days after the appointment and then removed. An essential session cookie lets you continue after a reload. The project assistant does not send your text to an AI service. A booking reserves 30 minutes in Belgian time and shares your name, email and brief with Dries. No automatic invitation is sent. The WhatsApp link opens your brief as a draft that you send yourself. To have your data removed, contact Dries on WhatsApp and mention your project code.',
};
export const siteCopy: Record<SourceLocale, SiteCopy> = { nl, fr, en };

/** First question on the homepage, with who, what and where in plain words. A language without it leaves it out. */
export const aboutStudio: Partial<Record<Locale, [question: string, answer: string]>> = {
  nl: ['Wie is Make It Big?', 'Een studio in Ranst, bij Antwerpen, en productiepartner voor monumentale sculpturen, winkelinstallaties en kinetische objecten. Van concept en 3D-model tot bouw en plaatsing. Voor marketingbureaus, merken, architecten, kunstenaars, festivals en musea in België, Nederland en Luxemburg. Ontwerp, engineering en productie bespreek je met dezelfde persoon: Dries.'],
  fr: ['Qui est Make It Big ?', 'Un studio situé à Ranst, près d’Anvers, et le partenaire de production de sculptures monumentales, d’installations pour boutiques et d’objets cinétiques. Du concept et du modèle 3D à la construction et à la pose. Pour les agences, les marques, les architectes, les artistes, les festivals et les musées en Belgique, au Luxembourg et aux Pays-Bas. Design, ingénierie et fabrication se discutent avec la même personne : Dries.'],
  en: ['Who is Make It Big?', 'A studio in Ranst, near Antwerp, and a production partner for monumental sculptures, retail installations and kinetic objects. From concept and 3D model to construction and installation. For marketing agencies, brands, architects, artists, festivals and museums in Belgium, the Netherlands and Luxembourg. You discuss design, engineering and production with the same person: Dries.'],
};
