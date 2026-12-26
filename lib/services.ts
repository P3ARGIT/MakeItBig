export const locales = ['nl', 'fr', 'en'] as const;
export type Locale = (typeof locales)[number];
export const siteOrigin = 'https://make-it-big-studio.pearkiddo.chatgpt.site';
export const address = 'Ter Stratenweg 29, 2520 Ranst';
export const phone = '+32472276809';
export const whatsapp = 'https://wa.me/32472276809';

/** Order here is the order on the site. English names double as the stored value in project briefs. */
export const sculptureSlugs = ['retail-installations', 'interactive-sculptures', 'cnc-sculptures', '3d-modeling', '3d-visualisation'] as const;
export const technicalSlugs = ['cad-engineering', 'reverse-engineering', 'prototyping', '3d-printing', 'scale-models'] as const;
export const serviceSlugs = [...sculptureSlugs, ...technicalSlugs] as const;
export type ServiceSlug = (typeof serviceSlugs)[number];

export type ServiceCopy = {
  name: string;
  /** One line under the service on the homepage. */
  line: string;
  /** Search result title, without the brand. */
  seo: string;
  title: string;
  intro: string;
  uses: string[];
  gets: string[];
  bring: string;
  choices: string;
  faq: [string, string][];
};
type Service = { image: string; alt: Record<Locale, string>; related: ServiceSlug[] } & Record<Locale, ServiceCopy>;

export const services: Record<ServiceSlug, Service> = {
  'retail-installations': {
    image: 'retail', related: ['interactive-sculptures', 'cnc-sculptures', '3d-visualisation'],
    alt: { nl: '3D-render van een winkelraam bij avond met een reusachtige witte kat in een oranje ruimte', fr: 'Rendu 3D d’une vitrine le soir, avec un chat blanc géant dans un espace orange', en: '3D render of a shop window at dusk with a giant white cat in an orange room' },
    nl: {
      name: 'Winkelinstallaties', line: 'Sculpturen waarvoor mensen de winkel binnenstappen.', seo: 'Winkelinstallatie of etalagesculptuur laten maken',
      title: 'Een winkel die mensen willen zien.',
      intro: 'Eén groot, onverwacht object verandert een winkel in een bestemming. Wij werken jouw concept uit tot een sculptuur die past in de ruimte, veilig staat en op tijd klaar is. Voor merken, retaildesigners en architecten in België, Nederland en Luxemburg.',
      uses: ['Centraal werk in een flagshipstore', 'Etalages en gevelobjecten', 'Pop-ups en productlanceringen', 'Hangende sculpturen in een vide of atrium', 'Displays en sokkels in dezelfde vormtaal'],
      gets: ['Een 3D-model in jullie winkelplan', 'Renders vanaf de ingang en de straat', 'Een schaalmodel of materiaalproef om goed te keuren', 'Een bouwplan met draagstructuur, delen en naden', 'De sculptuur, met afspraken over transport en plaatsing'],
      bring: 'Een concept, moodboard of schets, het grondplan met plafondhoogte en de openingsdatum. Geef ook de breedte van deuren, lift en trap mee. Die bepalen in hoeveel delen het werk wordt gebouwd.',
      choices: 'Klanten komen dichtbij en raken alles aan. Daarom kiezen we huid, kleur en glans samen met slijtvastheid, reiniging en de brandeisen van het gebouw. Voor een pop-up van twee weken bouwen we anders dan voor een winkel die jaren open blijft.',
      faq: [['Werken jullie samen met ons ontwerpbureau?', 'Ja. Het bureau bewaakt het concept, wij vertalen het naar vorm, structuur en uitvoering. Je kunt ook zonder bureau bij ons terecht.'], ['Kunnen jullie een installatie van een ander merk namaken?', 'Nee. Een referentie helpt om sfeer en schaal te bespreken. Het werk zelf ontwerpen we nieuw of maken we naar jullie eigen ontwerp.'], ['Kan de sculptuur naar een volgende winkel verhuizen?', 'Als we dat vooraf weten, bouwen we ze demontabel, met verbindingen die meermaals open en dicht kunnen.'], ['Kan het plaatsen buiten de openingsuren?', 'Dat bespreken we per project, samen met de toegang tot het pand en de planning van andere aannemers.']],
    },
    fr: {
      name: 'Installations pour boutiques', line: 'Des sculptures qui donnent envie d’entrer.', seo: 'Installation pour boutique et sculpture de vitrine sur mesure',
      title: 'Une boutique que l’on vient voir.',
      intro: 'Un seul grand objet inattendu transforme une boutique en destination. Nous développons votre concept en une sculpture adaptée à l’espace, stable et prête à temps. Pour les marques, les designers retail et les architectes en Belgique, au Luxembourg et aux Pays-Bas.',
      uses: ['Pièce centrale d’un flagship', 'Vitrines et objets de façade', 'Pop-ups et lancements de produits', 'Sculptures suspendues dans un vide ou un atrium', 'Présentoirs et socles dans le même langage'],
      gets: ['Un modèle 3D dans le plan de votre boutique', 'Des rendus depuis l’entrée et la rue', 'Une maquette ou un essai de matière à valider', 'Un plan de construction avec structure, éléments et joints', 'La sculpture, avec des accords sur le transport et la pose'],
      bring: 'Un concept, un moodboard ou un croquis, le plan avec la hauteur sous plafond et la date d’ouverture. Indiquez aussi la largeur des portes, de l’ascenseur et des escaliers : elle détermine le nombre d’éléments.',
      choices: 'Les clients s’approchent et touchent tout. Nous choisissons donc peau, couleur et brillance en tenant compte de l’usure, du nettoyage et des exigences incendie du bâtiment. Un pop-up de deux semaines ne se construit pas comme une boutique ouverte pendant des années.',
      faq: [['Collaborez-vous avec notre agence de design ?', 'Oui. L’agence garde le concept, nous le traduisons en forme, en structure et en exécution. Vous pouvez aussi venir sans agence.'], ['Pouvez-vous copier l’installation d’une autre marque ?', 'Non. Une référence aide à parler d’ambiance et d’échelle. L’œuvre elle-même est une création nouvelle ou suit votre propre dessin.'], ['La sculpture peut-elle passer d’une boutique à l’autre ?', 'Si nous le savons d’avance, nous la construisons démontable, avec des assemblages que l’on peut rouvrir plusieurs fois.'], ['La pose est-elle possible en dehors des heures d’ouverture ?', 'Cela se discute projet par projet, avec l’accès au bâtiment et le planning des autres corps de métier.']],
    },
    en: {
      name: 'Retail Installations', line: 'Sculptures that make people walk in.', seo: 'Custom retail installations and window sculptures',
      title: 'A store people come to see.',
      intro: 'One large, unexpected object turns a store into a destination. We develop your concept into a sculpture that fits the space, stands safely and is ready on time. For brands, retail designers and architects in Belgium, the Netherlands and Luxembourg.',
      uses: ['Centrepiece of a flagship store', 'Shop windows and façade objects', 'Pop-ups and product launches', 'Hanging sculptures in a void or atrium', 'Displays and plinths in the same language'],
      gets: ['A 3D model inside your store plan', 'Renders from the entrance and the street', 'A scale model or material test to approve', 'A construction plan with frame, parts and seams', 'The sculpture, with agreements on transport and installation'],
      bring: 'A concept, mood board or sketch, the floor plan with ceiling height and the opening date. Include the width of doors, lift and stairs too. They decide how many parts the work is built in.',
      choices: 'Customers come close and touch everything. So we choose skin, colour and gloss together with wear, cleaning and the fire requirements of the building. A two-week pop-up is built differently from a store that stays open for years.',
      faq: [['Do you work with our design agency?', 'Yes. The agency guards the concept and we translate it into form, structure and execution. You can also come to us without an agency.'], ['Can you copy an installation by another brand?', 'No. A reference helps to discuss mood and scale. The work itself is newly designed or made to your own design.'], ['Can the sculpture move to another store?', 'If we know in advance, we build it to come apart, with joints that can be opened and closed many times.'], ['Can installation happen outside opening hours?', 'We discuss that per project, together with access to the building and the schedule of other contractors.']],
    },
  },
  'cad-engineering': {
    image: 'cad', related: ['reverse-engineering', 'prototyping', '3d-visualisation'],
    alt: { nl: '3D-render van een planetair tandwielstelsel met oranje zonnewiel', fr: 'Rendu 3D d’un train épicycloïdal avec pignon central orange', en: '3D render of a planetary gear set with an orange sun gear' },
    nl: {
      name: 'CAD-engineering', line: 'Onderdelen, samenstellingen en tekeningen waar een maker mee aan de slag kan.', seo: 'CAD-engineering en technische 3D-tekeningen',
      title: 'Technische 3D-modellen die kloppen tot op de tekening.',
      intro: 'Van een los idee of een oude werktekening naar een maatvast CAD-model met stuklijst en productietekeningen. Voor maakbedrijven, technische diensten en ontwerpers in België, Nederland en Luxemburg.',
      uses: ['Machineonderdelen, behuizingen en bevestigingen', 'Samenstellingen met bewegende of passende delen', '2D-tekeningen omzetten naar bewerkbare 3D-modellen', 'Bestaande modellen aanpassen voor een andere productiemethode'],
      gets: ['Een parametrisch of vast 3D-model', 'Uitwisselbestanden zoals STEP, en STL of 3MF voor 3D-print', 'Maattekeningen in PDF of DXF waar dat nodig is', 'Een korte toelichting bij keuzes, passingen en aandachtspunten'],
      bring: 'Een schets met hoofdmaten, een foto naast een meetlat of een bestaand CAD-bestand is genoeg om te beginnen. Vertel ook waar het onderdeel aan vast zit en welke krachten of temperaturen het ziet.',
      choices: 'Materiaal en productiemethode bepalen mee hoe een onderdeel getekend wordt: wanddikte, afronding, schroefdraad en toleranties. Daarom leggen we die vast vóór het detailwerk begint.',
      faq: [['Welke bestandsformaten kan ik krijgen?', 'STEP is de gangbare keuze voor verdere bewerking, STL of 3MF voor 3D-print en DXF of PDF voor tekeningen. Werk je met een specifiek pakket, vermeld dat dan in je aanvraag.'], ['Is een sterkteberekening inbegrepen?', 'Niet standaard. Voor dragende, veiligheidskritische of gekeurde onderdelen is een berekening door een bevoegd ingenieur nodig. Zeg het vooraf, dan nemen we dat mee in de aanpak.'], ['Kan ik alleen een tekening laten maken?', 'Ja. Een opdracht kan stoppen bij het model of de tekening. Productie is een aparte keuze.']],
    },
    fr: {
      name: 'Ingénierie CAO', line: 'Des pièces, des assemblages et des plans qu’un fabricant peut utiliser directement.', seo: 'Ingénierie CAO et plans techniques 3D',
      title: 'Des modèles 3D techniques, justes jusqu’au plan.',
      intro: 'D’une simple idée ou d’un ancien plan à un modèle CAO coté, avec nomenclature et plans de fabrication. Pour les entreprises, les services techniques et les designers en Belgique, au Luxembourg et aux Pays-Bas.',
      uses: ['Pièces de machine, boîtiers et fixations', 'Assemblages avec pièces mobiles ou ajustées', 'Conversion de plans 2D en modèles 3D modifiables', 'Adaptation de modèles existants à un autre procédé'],
      gets: ['Un modèle 3D paramétrique ou figé', 'Des fichiers d’échange comme STEP, et STL ou 3MF pour l’impression 3D', 'Des plans cotés en PDF ou DXF si nécessaire', 'Une brève note sur les choix, les ajustements et les points d’attention'],
      bring: 'Un croquis avec les cotes principales, une photo à côté d’une règle ou un fichier CAO existant suffit pour commencer. Précisez aussi à quoi la pièce se fixe et quelles forces ou températures elle subit.',
      choices: 'Le matériau et le procédé influencent le dessin d’une pièce : épaisseur, rayons, filetages et tolérances. Nous les fixons donc avant de détailler.',
      faq: [['Quels formats de fichier puis-je recevoir ?', 'STEP convient à la plupart des usages, STL ou 3MF à l’impression 3D, DXF ou PDF aux plans. Si vous travaillez avec un logiciel précis, indiquez-le dans votre demande.'], ['Un calcul de résistance est-il inclus ?', 'Pas par défaut. Une pièce porteuse, critique pour la sécurité ou soumise à homologation demande un calcul par un ingénieur habilité. Signalez-le dès le départ pour l’intégrer à la démarche.'], ['Puis-je commander uniquement un plan ?', 'Oui. Une mission peut s’arrêter au modèle ou au plan. La fabrication est un choix distinct.']],
    },
    en: {
      name: 'CAD Engineering', line: 'Parts, assemblies and drawings a manufacturer can work from.', seo: 'CAD engineering and technical 3D drawings',
      title: 'Technical 3D models that hold up on the drawing.',
      intro: 'From a loose idea or an old shop drawing to a dimensioned CAD model with parts list and production drawings. For manufacturers, technical departments and designers in Belgium, the Netherlands and Luxembourg.',
      uses: ['Machine parts, enclosures and brackets', 'Assemblies with moving or mating parts', 'Turning 2D drawings into editable 3D models', 'Adapting existing models to another production method'],
      gets: ['A parametric or fixed 3D model', 'Exchange files such as STEP, and STL or 3MF for 3D printing', 'Dimensioned drawings in PDF or DXF where needed', 'A short note on choices, fits and points to watch'],
      bring: 'A sketch with the main dimensions, a photo next to a ruler or an existing CAD file is enough to begin. Tell us what the part attaches to and which loads or temperatures it sees.',
      choices: 'Material and production method shape how a part is drawn: wall thickness, radii, threads and tolerances. We settle those before the detail work starts.',
      faq: [['Which file formats can I get?', 'STEP suits most further work, STL or 3MF suits 3D printing, and DXF or PDF suits drawings. If you use a specific package, mention it in your request.'], ['Is a strength calculation included?', 'Not by default. Load-bearing, safety-critical or certified parts need a calculation by a qualified engineer. Tell us up front so it becomes part of the approach.'], ['Can I order only a drawing?', 'Yes. An assignment can stop at the model or the drawing. Production is a separate choice.']],
    },
  },
  'reverse-engineering': {
    image: 'reverse', related: ['cad-engineering', '3d-printing', 'prototyping'],
    alt: { nl: '3D-render van een flens die half uit een puntenwolk en half uit massief metaal bestaat', fr: 'Rendu 3D d’une bride, moitié nuage de points, moitié métal massif', en: '3D render of a flange that is half point cloud, half solid metal' },
    nl: {
      name: 'Reverse engineering', line: 'Een bestaand of versleten onderdeel terug naar een bewerkbaar model.', seo: 'Reverse engineering en 3D-scan naar CAD',
      title: 'Geen tekening meer? Dan maken we ze opnieuw.',
      intro: 'Een onderdeel dat niet meer leverbaar is, een handgemaakte vorm of een scan die je niet kunt bewerken: we bouwen het op tot een zuiver 3D-model dat opnieuw gemaakt kan worden.',
      uses: ['Versleten of niet meer leverbare onderdelen', 'Scandata of puntenwolken omzetten naar CAD', 'Handgemaakte vormen en maquettes digitaliseren', 'Nieuwe delen laten aansluiten op iets bestaands'],
      gets: ['Een bewerkbaar CAD-model of een gesloten mesh', 'Opgemeten hoofdmaten en passingen op tekening', 'Een vergelijking met het origineel waar maatvoering telt', 'Bestanden voor 3D-print, frezen of verdere engineering'],
      bring: 'Foto’s van alle kanten met een meetlat ernaast, het onderdeel zelf of een bestaande scan in STL of OBJ. Vermeld welke vlakken moeten passen en welke gewoon mogen volgen.',
      choices: 'Opmeten met de schuifmaat, fotogrammetrie of een 3D-scan: de vorm en de vereiste nauwkeurigheid bepalen welke methode past. We spreken die af in de offerte.',
      faq: [['Kan het ook als het onderdeel gebroken is?', 'Vaak wel, zolang de delen samen de vorm nog tonen. Ontbrekende stukken reconstrueren we uit symmetrie, aansluitende delen of foto’s, en we duiden aan wat een aanname is.'], ['Mag elk onderdeel nagemaakt worden?', 'Nee. Octrooien, modelrechten en merken kunnen gelden. Je bevestigt dat je het onderdeel mag laten reproduceren.'], ['Ik heb al een scan. Is dat genoeg?', 'Meestal is dat een goed begin. Een scan is een verzameling punten of driehoeken en nog geen CAD-model. We bouwen de vlakken, assen en gaten opnieuw op.']],
    },
    fr: {
      name: 'Rétro-ingénierie', line: 'D’une pièce existante ou usée à un modèle modifiable.', seo: 'Rétro-ingénierie et scan 3D vers CAO',
      title: 'Plus de plan ? Nous le recréons.',
      intro: 'Une pièce introuvable, une forme faite à la main ou un scan impossible à modifier : nous le reconstruisons en un modèle 3D propre, prêt à être fabriqué de nouveau.',
      uses: ['Pièces usées ou qui ne sont plus livrables', 'Conversion de scans ou de nuages de points en CAO', 'Numérisation de formes artisanales et de maquettes', 'Raccord de nouvelles pièces à un ensemble existant'],
      gets: ['Un modèle CAO modifiable ou un maillage fermé', 'Les cotes principales et ajustements relevés sur plan', 'Une comparaison avec l’original là où les cotes comptent', 'Des fichiers pour l’impression 3D, le fraisage ou la suite des études'],
      bring: 'Des photos de tous les côtés avec une règle, la pièce elle-même ou un scan existant en STL ou OBJ. Indiquez quelles faces doivent s’ajuster et lesquelles peuvent simplement suivre.',
      choices: 'Relevé au pied à coulisse, photogrammétrie ou scan 3D : la forme et la précision requise déterminent la méthode. Nous la fixons dans le devis.',
      faq: [['Est-ce possible si la pièce est cassée ?', 'Souvent, oui, tant que les morceaux montrent encore la forme. Les parties manquantes sont reconstruites par symétrie, d’après les pièces voisines ou des photos, et nous signalons chaque hypothèse.'], ['Peut-on reproduire n’importe quelle pièce ?', 'Non. Des brevets, dessins ou marques peuvent s’appliquer. Vous confirmez que vous avez le droit de faire reproduire la pièce.'], ['J’ai déjà un scan. Est-ce suffisant ?', 'C’est généralement un bon départ. Un scan est un ensemble de points ou de triangles, pas encore un modèle CAO. Nous reconstruisons les faces, les axes et les perçages.']],
    },
    en: {
      name: 'Reverse Engineering', line: 'From an existing or worn part back to an editable model.', seo: 'Reverse engineering and 3D scan to CAD',
      title: 'Drawing lost? We make it again.',
      intro: 'A part you can no longer order, a handmade form or a scan you cannot edit: we rebuild it as a clean 3D model that can be made again.',
      uses: ['Worn or discontinued parts', 'Turning scan data or point clouds into CAD', 'Digitising handmade forms and models', 'Fitting new parts to something that already exists'],
      gets: ['An editable CAD model or a closed mesh', 'Measured key dimensions and fits on a drawing', 'A comparison with the original where dimensions matter', 'Files for 3D printing, milling or further engineering'],
      bring: 'Photos from every side with a ruler in view, the part itself or an existing scan in STL or OBJ. Say which faces must fit and which can simply follow.',
      choices: 'Callipers, photogrammetry or a 3D scan: the shape and the accuracy you need decide which method fits. We agree on it in the quote.',
      faq: [['Does it work if the part is broken?', 'Often, as long as the pieces still show the shape. Missing areas are rebuilt from symmetry, neighbouring parts or photos, and we mark what is an assumption.'], ['Can any part be copied?', 'No. Patents, design rights and trademarks can apply. You confirm that you are allowed to have the part reproduced.'], ['I already have a scan. Is that enough?', 'It is usually a good start. A scan is a set of points or triangles, not yet a CAD model. We rebuild the faces, axes and holes.']],
    },
  },
  '3d-modeling': {
    image: 'modelling', related: ['3d-visualisation', 'cnc-sculptures', '3d-printing'],
    alt: { nl: '3D-render van een steigerend paard, half draadmodel en half klei', fr: 'Rendu 3D d’un cheval cabré, moitié filaire, moitié argile', en: '3D render of a rearing horse, half wireframe and half clay' },
    nl: {
      name: '3D-modellering', line: 'Vrije en organische vormen, klaar om te tonen of te maken.', seo: '3D-modellering en 3D-ontwerp op maat',
      title: 'Van eerste schets naar een vorm die klopt.',
      intro: 'Je idee krijgt volume, verhouding en detail voordat er materiaal aan te pas komt. Voor ontwerpers, kunstenaars, architecten en merken die een vorm zoeken die nog niet bestaat.',
      uses: ['Sculpturen, objecten en tentoonstellingselementen', 'Logo’s, letters en karakters in drie dimensies', 'Organische vormen die in klassiek CAD lastig zijn', 'Modellen klaarmaken voor 3D-print of frezen'],
      gets: ['Een 3D-model in het afgesproken formaat', 'Beelden van tussenstappen om op te reageren', 'Een gesloten, maakbare mesh als productie volgt', 'Een opdeling in delen wanneer het object groot is'],
      bring: 'Schetsen, foto’s, een moodboard of een bestaand model in OBJ of STL. Geef de gewenste eindmaat mee, want die bepaalt hoeveel detail zinvol is.',
      choices: 'Een model voor beeld mag anders in elkaar zitten dan een model voor productie. Vertel waar het voor dient, dan stemmen we wanddikte, detail en naden daarop af.',
      faq: [['Hoeveel correctierondes zijn er?', 'Het aantal rondes en de tussenstappen staan in de offerte, zodat je weet wanneer je kunt bijsturen.'], ['Is een model van internet bruikbaar?', 'Soms. We controleren of de mesh gesloten is en of de licentie jouw gebruik toelaat.'], ['Van wie is het model?', 'De overdracht van bestanden en gebruiksrechten leggen we vast in de offerte.']],
    },
    fr: {
      name: 'Modélisation 3D', line: 'Des formes libres et organiques, prêtes à montrer ou à fabriquer.', seo: 'Modélisation 3D et design 3D sur mesure',
      title: 'Du premier croquis à une forme juste.',
      intro: 'Votre idée prend volume, proportion et détail avant de toucher à la matière. Pour les designers, artistes, architectes et marques en quête d’une forme qui n’existe pas encore.',
      uses: ['Sculptures, objets et éléments d’exposition', 'Logos, lettres et personnages en trois dimensions', 'Formes organiques difficiles en CAO classique', 'Préparation de modèles pour l’impression 3D ou le fraisage'],
      gets: ['Un modèle 3D au format convenu', 'Des images intermédiaires pour réagir', 'Un maillage fermé et réalisable si la fabrication suit', 'Une découpe en parties quand l’objet est grand'],
      bring: 'Des croquis, des photos, un moodboard ou un modèle existant en OBJ ou STL. Donnez la taille finale souhaitée : elle détermine le niveau de détail utile.',
      choices: 'Un modèle destiné à l’image ne se construit pas comme un modèle destiné à la fabrication. Dites-nous à quoi il sert et nous adaptons épaisseurs, détails et joints.',
      faq: [['Combien de tours de corrections ?', 'Le nombre de tours et les étapes intermédiaires figurent dans le devis, pour que vous sachiez quand intervenir.'], ['Un modèle trouvé en ligne est-il utilisable ?', 'Parfois. Nous vérifions que le maillage est fermé et que la licence permet votre usage.'], ['À qui appartient le modèle ?', 'La remise des fichiers et les droits d’utilisation sont fixés dans le devis.']],
    },
    en: {
      name: '3D Modeling', line: 'Free and organic forms, ready to show or to make.', seo: '3D modeling and custom 3D design',
      title: 'From first sketch to a form that works.',
      intro: 'Your idea gets volume, proportion and detail before any material is involved. For designers, artists, architects and brands looking for a form that does not exist yet.',
      uses: ['Sculptures, objects and exhibition elements', 'Logos, letters and characters in three dimensions', 'Organic forms that are awkward in classic CAD', 'Preparing models for 3D printing or milling'],
      gets: ['A 3D model in the agreed format', 'Images of the steps in between to react to', 'A closed, makeable mesh when production follows', 'A division into parts when the object is large'],
      bring: 'Sketches, photos, a mood board or an existing model in OBJ or STL. Include the final size you want, because it decides how much detail makes sense.',
      choices: 'A model for images can be built differently from a model for production. Tell us what it is for and we match wall thickness, detail and seams to it.',
      faq: [['How many revision rounds are there?', 'The number of rounds and the steps in between are in the quote, so you know when you can steer.'], ['Can I use a model from the internet?', 'Sometimes. We check that the mesh is closed and that the licence allows your use.'], ['Who owns the model?', 'File handover and usage rights are set out in the quote.']],
    },
  },
  '3d-visualisation': {
    image: 'visualisation', related: ['3d-modeling', 'scale-models', 'cad-engineering'],
    alt: { nl: '3D-productrender van een oranje designlamp op een stenen sokkel', fr: 'Rendu produit 3D d’une lampe design orange sur un socle en pierre', en: '3D product render of an orange design lamp on a stone plinth' },
    nl: {
      name: '3D-visualisatie', line: 'Beelden van iets dat er nog niet staat.', seo: '3D-visualisatie, productrenders en 3D-renders',
      title: 'Laat het zien voordat het bestaat.',
      intro: 'Overtuigende renders van producten, installaties en ruimtes. Om een beslissing te krijgen, een dossier te versterken of te verkopen voordat de productie loopt.',
      uses: ['Productbeelden voor webshop, brochure of lancering', 'Voorstellen voor beursstanden en installaties', 'Beelden bij een vergunning, aanbesteding of subsidiedossier', 'Materiaal- en kleurvarianten naast elkaar'],
      gets: ['Stilstaande beelden in de afgesproken resolutie', 'Varianten in kleur, materiaal of standpunt', 'Beelden met transparante achtergrond waar nuttig', 'Animatie of draaibaar 3D-model als dat is afgesproken'],
      bring: 'Een 3D-model, tekeningen of goede foto’s, plus voorbeelden van de sfeer die je zoekt. Vermeld waar de beelden komen: drukwerk vraagt meer resolutie dan een website.',
      choices: 'Een neutrale studiofoto, een sfeerbeeld of een technische doorsnede vertelt telkens iets anders. We kiezen samen wat je publiek moet begrijpen.',
      faq: [['Kunnen jullie werken met onze CAD-bestanden?', 'STEP en gangbare meshformaten zijn een goed vertrekpunt. Zware samenstellingen vereenvoudigen we eerst.'], ['Kan een render een productfoto vervangen?', 'Voor veel toepassingen wel. Een render moet het werkelijke product wel eerlijk tonen, dus kleuren en materialen toetsen we aan stalen of foto’s.'], ['Kan het model later ook gemaakt worden?', 'Dat kan een vervolg zijn. Een visualisatiemodel krijgt dan eerst een technische uitwerking.']],
    },
    fr: {
      name: 'Visualisation 3D', line: 'Des images de ce qui n’existe pas encore.', seo: 'Visualisation 3D, rendus produit et rendus 3D',
      title: 'Montrez-le avant qu’il n’existe.',
      intro: 'Des rendus convaincants de produits, d’installations et d’espaces. Pour obtenir une décision, renforcer un dossier ou vendre avant le lancement de la production.',
      uses: ['Images produit pour boutique en ligne, brochure ou lancement', 'Propositions de stands et d’installations', 'Images pour un permis, un marché public ou un dossier de subvention', 'Variantes de matière et de couleur côte à côte'],
      gets: ['Des images fixes dans la résolution convenue', 'Des variantes de couleur, de matière ou de point de vue', 'Des images sur fond transparent si utile', 'Une animation ou un modèle 3D à faire pivoter, si convenu'],
      bring: 'Un modèle 3D, des plans ou de bonnes photos, avec des exemples de l’ambiance recherchée. Indiquez où les images seront utilisées : l’impression demande plus de résolution qu’un site web.',
      choices: 'Une vue studio neutre, une image d’ambiance ou une coupe technique ne racontent pas la même chose. Nous choisissons ensemble ce que votre public doit comprendre.',
      faq: [['Pouvez-vous travailler avec nos fichiers CAO ?', 'STEP et les formats de maillage courants sont un bon point de départ. Les gros assemblages sont d’abord simplifiés.'], ['Un rendu peut-il remplacer une photo produit ?', 'Dans bien des cas, oui. Il doit montrer le produit réel avec honnêteté : couleurs et matières sont comparées à des échantillons ou des photos.'], ['Le modèle peut-il ensuite être fabriqué ?', 'C’est une suite possible. Le modèle de visualisation passe alors d’abord par une étude technique.']],
    },
    en: {
      name: '3D Visualisation', line: 'Images of something that is not there yet.', seo: '3D visualisation, product renders and 3D rendering',
      title: 'Show it before it exists.',
      intro: 'Convincing renders of products, installations and spaces. To get a decision, strengthen a proposal or sell before production starts.',
      uses: ['Product images for a shop, brochure or launch', 'Proposals for exhibition stands and installations', 'Images for a permit, tender or grant application', 'Material and colour variants side by side'],
      gets: ['Still images in the agreed resolution', 'Variants in colour, material or viewpoint', 'Images on a transparent background where useful', 'Animation or a rotatable 3D model if agreed'],
      bring: 'A 3D model, drawings or good photos, plus examples of the mood you want. Say where the images will appear: print needs more resolution than a website.',
      choices: 'A neutral studio shot, a mood image and a technical section each tell something different. We choose together what your audience needs to understand.',
      faq: [['Can you work with our CAD files?', 'STEP and common mesh formats are a good starting point. We simplify heavy assemblies first.'], ['Can a render replace a product photo?', 'For many uses, yes. It must show the real product honestly, so colours and materials are checked against samples or photos.'], ['Can the model be made afterwards?', 'That can be a next step. A visualisation model then gets a technical design first.']],
    },
  },
  prototyping: {
    image: 'prototyping', related: ['cad-engineering', '3d-printing', 'reverse-engineering'],
    alt: { nl: '3D-render van vier versies van een draaiknop, van ruwe cilinder tot oranje eindproduct', fr: 'Rendu 3D de quatre versions d’un bouton, du cylindre brut au produit fini orange', en: '3D render of four versions of a control knob, from rough cylinder to finished orange product' },
    nl: {
      name: 'Prototyping', line: 'Testen, bijsturen en opnieuw, tot het product klopt.', seo: 'Prototype laten maken en productontwikkeling',
      title: 'Een prototype dat je vragen beantwoordt.',
      intro: 'Past het, voelt het goed, begrijpt een klant het? Een tastbare versie zegt meer dan een vergadering. We ontwerpen en maken prototypes in stappen, met telkens één duidelijke vraag.',
      uses: ['Vorm- en pasmodellen voor nieuwe producten', 'Functionele proefstukken en testopstellingen', 'Presentatiemodellen voor investeerders of klanten', 'Kleine reeksen voor een eerste markttest'],
      gets: ['Een plan met de vragen per versie', 'Een fysiek prototype in het gekozen materiaal', 'Het aangepaste 3D-model na elke ronde', 'Aandachtspunten voor latere serieproductie'],
      bring: 'Een schets, een bestaand product dat beter kan of een CAD-model. Vertel vooral wat je met het prototype wilt weten of bewijzen.',
      choices: 'Een eerste versie mag snel en ruw zijn. Pas als vorm en functie kloppen, loont het om materiaal en afwerking te benaderen zoals het eindproduct.',
      faq: [['Kunnen we een geheimhouding afspreken?', 'Ja. Vraag erom voordat je gevoelige bestanden deelt, dan regelen we dat eerst.'], ['Is een prototype sterk genoeg om te gebruiken?', 'Dat hangt af van materiaal, printrichting en belasting. We spreken vooraf af wat het model moet kunnen en waar de grens ligt.'], ['Kan ik daarna in serie produceren?', 'Een prototype is geen serieproduct. Voor grotere aantallen past vaak een andere techniek, en het ontwerp moet daarop afgestemd worden.']],
    },
    fr: {
      name: 'Prototypage', line: 'Tester, ajuster et recommencer jusqu’au bon produit.', seo: 'Prototypage et développement de produit',
      title: 'Un prototype qui répond à vos questions.',
      intro: 'Est-ce que ça s’ajuste, est-ce agréable en main, le client comprend-il ? Une version tangible en dit plus qu’une réunion. Nous concevons et réalisons des prototypes par étapes, avec chaque fois une question précise.',
      uses: ['Modèles de forme et d’ajustement pour nouveaux produits', 'Pièces d’essai fonctionnelles et bancs de test', 'Modèles de présentation pour investisseurs ou clients', 'Petites séries pour un premier test de marché'],
      gets: ['Un plan avec les questions de chaque version', 'Un prototype physique dans le matériau choisi', 'Le modèle 3D mis à jour après chaque tour', 'Des points d’attention pour une future série'],
      bring: 'Un croquis, un produit existant à améliorer ou un modèle CAO. Dites surtout ce que vous voulez apprendre ou prouver avec le prototype.',
      choices: 'Une première version peut être rapide et brute. Ce n’est qu’une fois la forme et la fonction validées qu’il vaut la peine d’approcher la matière et la finition du produit final.',
      faq: [['Peut-on signer un accord de confidentialité ?', 'Oui. Demandez-le avant de partager des fichiers sensibles et nous le réglons d’abord.'], ['Un prototype est-il assez solide pour être utilisé ?', 'Cela dépend du matériau, du sens d’impression et de la charge. Nous convenons d’avance de ce que le modèle doit supporter et de ses limites.'], ['Puis-je ensuite produire en série ?', 'Un prototype n’est pas un produit de série. De plus grandes quantités demandent souvent une autre technique, et une conception adaptée.']],
    },
    en: {
      name: 'Prototyping', line: 'Test, adjust and repeat until the product is right.', seo: 'Prototyping and product development',
      title: 'A prototype that answers your questions.',
      intro: 'Does it fit, does it feel right, does a customer get it? A tangible version says more than a meeting. We design and make prototypes in steps, each with one clear question.',
      uses: ['Form and fit models for new products', 'Functional test pieces and test set-ups', 'Presentation models for investors or customers', 'Small runs for a first market test'],
      gets: ['A plan with the questions for each version', 'A physical prototype in the chosen material', 'The updated 3D model after each round', 'Points to watch for later series production'],
      bring: 'A sketch, an existing product that could be better or a CAD model. Above all, tell us what you want to learn or prove with the prototype.',
      choices: 'A first version can be quick and rough. Once form and function are right, it pays to approach the material and finish of the final product.',
      faq: [['Can we agree on confidentiality?', 'Yes. Ask before you share sensitive files and we will arrange it first.'], ['Is a prototype strong enough to use?', 'That depends on material, print direction and load. We agree in advance what the model must do and where the limit is.'], ['Can I go into series production afterwards?', 'A prototype is not a series product. Larger quantities often need another technique, and a design that suits it.']],
    },
  },
  '3d-printing': {
    image: 'printing', related: ['prototyping', '3d-modeling', 'scale-models'],
    alt: { nl: '3D-render van een witte geprinte gyroïde bol op een printplaat', fr: 'Rendu 3D d’une sphère gyroïde blanche imprimée sur un plateau', en: '3D render of a white printed gyroid sphere on a build plate' },
    nl: {
      name: '3D-printen', line: 'Van digitaal bestand naar iets dat je vasthoudt.', seo: '3D-printen op maat voor bedrijven en ontwerpers',
      title: 'Van digitaal ontwerp naar tastbaar object.',
      intro: 'Prototypes, objecten, onderdelen en vormen die met geen andere techniek te maken zijn. Je bespreekt je ontwerp rechtstreeks met Dries, zodat model, materiaal en printmethode op elkaar passen.',
      uses: ['Prototypes en presentatiemodellen', 'Merkobjecten, relatiegeschenken en trofeeën', 'Hulpstukken, mallen en vervangdelen', 'Onderdelen van grotere installaties'],
      gets: ['Een controle van je bestand op printbaarheid', 'Een voorstel voor materiaal en printmethode', 'De geprinte delen, ruw of afgewerkt', 'Advies over montage bij grote objecten'],
      bring: 'Een STL, OBJ of STEP met de buitenmaten en het aantal. Heb je enkel een schets, dan begint het project met 3D-modellering.',
      choices: 'Sterkte, detail, gewicht en binnen- of buitengebruik sturen de materiaalkeuze. Zichtbare lagen kunnen blijven, of het oppervlak wordt geschuurd, gecoat en gelakt.',
      faq: [['Hoe groot kan een print zijn?', 'Grote ontwerpen worden opgedeeld en verlijmd of verbonden. Geef de gewenste eindmaat door, dan bekijken we de beste opdeling.'], ['Wat kost 3D-printen?', 'De prijs hangt af van volume, materiaal, aantal en afwerking. Na het bekijken van je bestand krijg je een prijs op maat.'], ['Kan ik één stuk bestellen?', 'Ja, een enkel stuk aanvragen kan.']],
    },
    fr: {
      name: 'Impression 3D', line: 'D’un fichier numérique à un objet que l’on tient.', seo: 'Impression 3D sur mesure pour entreprises et designers',
      title: 'Du design numérique à l’objet.',
      intro: 'Prototypes, objets, pièces et formes qu’aucune autre technique ne permet. Vous discutez de votre projet directement avec Dries, pour accorder modèle, matériau et procédé.',
      uses: ['Prototypes et modèles de présentation', 'Objets de marque, cadeaux d’affaires et trophées', 'Gabarits, accessoires et pièces de remplacement', 'Éléments d’installations plus grandes'],
      gets: ['Un contrôle de la faisabilité de votre fichier', 'Une proposition de matériau et de procédé', 'Les pièces imprimées, brutes ou finies', 'Des conseils de montage pour les grands objets'],
      bring: 'Un STL, OBJ ou STEP avec les dimensions et la quantité. Si vous n’avez qu’un croquis, le projet commence par la modélisation 3D.',
      choices: 'Résistance, détail, poids et usage intérieur ou extérieur guident le choix du matériau. Les couches peuvent rester visibles, ou la surface est poncée, enduite et laquée.',
      faq: [['Quelle taille maximale ?', 'Les grands modèles sont divisés puis collés ou assemblés. Indiquez la taille finale souhaitée et nous étudions la meilleure découpe.'], ['Combien coûte l’impression 3D ?', 'Le prix dépend du volume, du matériau, de la quantité et de la finition. Après examen de votre fichier, vous recevez un prix sur mesure.'], ['Puis-je commander une seule pièce ?', 'Oui, vous pouvez demander une pièce unique.']],
    },
    en: {
      name: '3D Printing', line: 'From a digital file to something you can hold.', seo: 'Custom 3D printing for companies and designers',
      title: 'From digital design to tangible object.',
      intro: 'Prototypes, objects, parts and forms no other technique can make. You discuss your design directly with Dries, so model, material and printing method suit each other.',
      uses: ['Prototypes and presentation models', 'Branded objects, gifts and trophies', 'Fixtures, jigs and replacement parts', 'Components for larger installations'],
      gets: ['A check of your file for printability', 'A proposal for material and printing method', 'The printed parts, raw or finished', 'Advice on assembly for large objects'],
      bring: 'An STL, OBJ or STEP with overall dimensions and quantity. If you only have a sketch, the project starts with 3D modeling.',
      choices: 'Strength, detail, weight and indoor or outdoor use steer the choice of material. Visible layers can stay, or the surface is sanded, coated and painted.',
      faq: [['How large can a print be?', 'Large designs are divided and glued or joined. Share the final size you want and we look for the best division.'], ['What does 3D printing cost?', 'The price depends on volume, material, quantity and finish. After we review your file you get a price for your project.'], ['Can I order a single piece?', 'Yes, you can ask for one piece.']],
    },
  },
  'cnc-sculptures': {
    image: 'cnc', related: ['retail-installations', 'interactive-sculptures', '3d-modeling'],
    alt: { nl: '3D-render van een leeuwenkop die half ruw en half afgewerkt uit wit schuim wordt gefreesd', fr: 'Rendu 3D d’une tête de lion fraisée dans une mousse blanche, moitié ébauchée, moitié finie', en: '3D render of a lion’s head milled from white foam, half roughed out and half finished' },
    nl: {
      name: 'CNC-sculpturen', line: 'Groot werk, gefreesd uit één duidelijke vorm.', seo: 'CNC-sculpturen, XXL-objecten en decorstukken op maat',
      title: 'Een sculpturaal idee. Op ware grootte.',
      intro: 'Blikvangers, letters, decorstukken en kunstwerken die van 3D-model naar freesplan naar fysieke vorm gaan. Voor kunstenaars, standenbouwers, merken en openbare ruimte.',
      uses: ['Sculpturen en kunst in opdracht', 'XXL-letters, logo’s en merkobjecten', 'Decor- en beursstukken', 'Mallen en reliëfs voor verdere afwerking'],
      gets: ['Een 3D-model dat klaar is om te frezen', 'Een voorstel voor materiaal, opdeling en ondersteuning', 'De gefreesde vorm, ruw of volledig afgewerkt', 'Afspraken over transport en plaatsing'],
      bring: 'Een schets, referentiefoto’s, een kleimodel of een STL of OBJ. Vermeld hoogte, breedte, diepte en de toegang tot de plek waar het werk komt.',
      choices: 'Een zichtbare freesstructuur, een glad voorbereid oppervlak of een gecoate en gelakte afwerking: de standplaats bepaalt veel. Buitenwerk vraagt een ander systeem dan een beursstand van drie dagen.',
      faq: [['Kan een sculptuur buiten staan?', 'Dat kan met een passend materiaal, coating en verankering. Geef standplaats en duur mee in je aanvraag.'], ['Hoe raakt een groot werk ter plaatse?', 'In delen, met naden op logische plekken. Doorgangen, draagkracht en montage bekijken we voor het ontwerp vastligt.'], ['Werken jullie met kunstenaars?', 'Ja. Het ontwerp en de artistieke beslissingen blijven bij de kunstenaar, de studio vertaalt ze naar een maakbaar plan.']],
    },
    fr: {
      name: 'Sculptures CNC', line: 'De grands volumes, fraisés d’une forme claire.', seo: 'Sculptures CNC, objets XXL et décors sur mesure',
      title: 'Une idée sculpturale. En grandeur réelle.',
      intro: 'Pièces maîtresses, lettres, décors et œuvres qui passent du modèle 3D au plan de fraisage, puis à la forme physique. Pour artistes, standistes, marques et espace public.',
      uses: ['Sculptures et œuvres sur commande', 'Lettres XXL, logos et objets de marque', 'Éléments de décor et de stand', 'Moules et reliefs à finir'],
      gets: ['Un modèle 3D prêt à fraiser', 'Une proposition de matériau, de découpe et de support', 'La forme fraisée, brute ou entièrement finie', 'Des accords sur le transport et la pose'],
      bring: 'Un croquis, des photos de référence, un modèle en argile ou un STL ou OBJ. Indiquez hauteur, largeur, profondeur et l’accès au lieu d’installation.',
      choices: 'Texture de fraisage visible, surface lisse préparée ou finition enduite et laquée : l’emplacement compte beaucoup. Une œuvre en extérieur demande un autre système qu’un stand de trois jours.',
      faq: [['Une sculpture peut-elle rester dehors ?', 'Oui, avec un matériau, un revêtement et un ancrage adaptés. Précisez le lieu et la durée dans votre demande.'], ['Comment acheminer une grande pièce ?', 'En parties, avec des joints placés logiquement. Passages, portance et montage sont étudiés avant de figer le design.'], ['Travaillez-vous avec des artistes ?', 'Oui. Le dessin et les décisions artistiques restent à l’artiste, le studio les traduit en un plan réalisable.']],
    },
    en: {
      name: 'CNC Sculptures', line: 'Large work, milled from one clear form.', seo: 'CNC sculptures, XXL objects and custom set pieces',
      title: 'A sculptural idea. At full size.',
      intro: 'Statement pieces, letters, set elements and artworks that go from 3D model to machining plan to physical form. For artists, stand builders, brands and public space.',
      uses: ['Sculptures and commissioned art', 'XXL letters, logos and branded objects', 'Set and exhibition pieces', 'Moulds and reliefs for further finishing'],
      gets: ['A 3D model that is ready to mill', 'A proposal for material, division and support', 'The milled form, raw or fully finished', 'Agreements on transport and installation'],
      bring: 'A sketch, reference photos, a clay model or an STL or OBJ. Include height, width, depth and the access to the place where the work will stand.',
      choices: 'A visible milling texture, a smooth prepared surface or a coated and painted finish: the location decides a lot. Outdoor work needs a different system from a three-day exhibition stand.',
      faq: [['Can a sculpture stand outdoors?', 'It can with a suitable material, coating and anchoring. Include the location and duration in your request.'], ['How does a large piece reach the site?', 'In parts, with seams in logical places. We look at passages, load capacity and assembly before the design is fixed.'], ['Do you work with artists?', 'Yes. The design and artistic decisions stay with the artist, and the studio translates them into a plan that can be made.']],
    },
  },
  'scale-models': {
    image: 'maquette', related: ['3d-printing', '3d-visualisation', '3d-modeling'],
    alt: { nl: '3D-render van een witte architectuurmaquette met één oranje toren', fr: 'Rendu 3D d’une maquette d’architecture blanche avec une tour orange', en: '3D render of a white architectural scale model with one orange tower' },
    nl: {
      name: 'Maquettes en schaalmodellen', line: 'Een gebouw, machine of terrein dat op tafel past.', seo: 'Maquette laten maken: architectuur en schaalmodellen',
      title: 'Grote plannen, klein genoeg om te bespreken.',
      intro: 'Een maquette maakt een plan begrijpelijk voor iedereen aan tafel. Voor architecten, steden en gemeenten, projectontwikkelaars, musea en industriële bedrijven.',
      uses: ['Architectuur- en stedenbouwkundige maquettes', 'Terrein- en landschapsmodellen', 'Schaalmodellen van machines en installaties', 'Modellen voor inspraak, bezoekerscentrum of museum'],
      gets: ['Een voorstel voor schaal, detail en materiaal', 'Een 3D-model dat geschikt is voor de gekozen schaal', 'De maquette, op sokkel als je dat wilt', 'Verwisselbare delen als er varianten zijn'],
      bring: 'Plannen, een BIM-export of een 3D-model, met de gewenste schaal of tafelmaat. Vertel ook wie ernaar kijkt en waar de maquette staat.',
      choices: 'Een abstract wit model stuurt het gesprek naar volume. Kleur en textuur maken het concreter. Details onder een halve millimeter verdwijnen op schaal, dus die vereenvoudigen we bewust.',
      faq: [['Welke schaal heb ik nodig?', 'Een gebouw wordt vaak op 1:100 of 1:200 getoond, een wijk op 1:500 of 1:1000. De tafelmaat en het gewenste detail geven de doorslag.'], ['Kan een maquette uit een BIM-model komen?', 'Ja, na vereenvoudiging. Dunne wanden, leuningen en kozijnen moeten verdikt worden om maakbaar te zijn.'], ['Kan de maquette later aangepast worden?', 'Als we dat vooraf weten, maken we delen uitneembaar.']],
    },
    fr: {
      name: 'Maquettes et modèles réduits', line: 'Un bâtiment, une machine ou un terrain sur une table.', seo: 'Maquettes d’architecture et modèles réduits sur mesure',
      title: 'De grands projets, assez petits pour en parler.',
      intro: 'Une maquette rend un projet compréhensible pour tous autour de la table. Pour architectes, villes et communes, promoteurs, musées et entreprises industrielles.',
      uses: ['Maquettes d’architecture et d’urbanisme', 'Modèles de terrain et de paysage', 'Modèles réduits de machines et d’installations', 'Modèles pour concertation, centre de visiteurs ou musée'],
      gets: ['Une proposition d’échelle, de détail et de matériau', 'Un modèle 3D adapté à l’échelle choisie', 'La maquette, sur socle si vous le souhaitez', 'Des parties interchangeables s’il y a des variantes'],
      bring: 'Des plans, un export BIM ou un modèle 3D, avec l’échelle ou la taille de table souhaitée. Dites aussi qui la regardera et où elle sera exposée.',
      choices: 'Un modèle blanc abstrait oriente la discussion vers les volumes. La couleur et la texture le rendent plus concret. Les détails de moins d’un demi-millimètre disparaissent à l’échelle : nous les simplifions volontairement.',
      faq: [['Quelle échelle choisir ?', 'Un bâtiment se montre souvent au 1:100 ou au 1:200, un quartier au 1:500 ou au 1:1000. La taille de la table et le détail voulu tranchent.'], ['Une maquette peut-elle venir d’un modèle BIM ?', 'Oui, après simplification. Parois fines, garde-corps et châssis doivent être épaissis pour être réalisables.'], ['Peut-on modifier la maquette plus tard ?', 'Si nous le savons d’avance, nous rendons certaines parties amovibles.']],
    },
    en: {
      name: 'Scale Models', line: 'A building, machine or site that fits on a table.', seo: 'Architectural scale models and custom maquettes',
      title: 'Big plans, small enough to discuss.',
      intro: 'A scale model makes a plan clear to everyone at the table. For architects, cities and municipalities, developers, museums and industrial companies.',
      uses: ['Architectural and urban planning models', 'Terrain and landscape models', 'Scale models of machines and installations', 'Models for public consultation, visitor centres or museums'],
      gets: ['A proposal for scale, detail and material', 'A 3D model suited to the chosen scale', 'The model, on a base if you want one', 'Exchangeable parts when there are variants'],
      bring: 'Plans, a BIM export or a 3D model, with the scale or table size you want. Tell us who will look at it and where it will stand.',
      choices: 'An abstract white model steers the conversation to volume. Colour and texture make it more concrete. Details below half a millimetre disappear at scale, so we simplify them on purpose.',
      faq: [['Which scale do I need?', 'A building is often shown at 1:100 or 1:200, a district at 1:500 or 1:1000. The table size and the detail you want decide.'], ['Can a model be made from BIM?', 'Yes, after simplification. Thin walls, railings and window frames need thickening before they can be made.'], ['Can the model be changed later?', 'If we know in advance, we make parts removable.']],
    },
  },
  'interactive-sculptures': {
    image: 'interactive', related: ['retail-installations', 'cnc-sculptures', '3d-modeling'],
    alt: { nl: '3D-render van een reuzenhoofd waarvan het gezicht op stalen cilinders naar voren schuift', fr: 'Rendu 3D d’une tête géante dont le visage avance sur des vérins en acier', en: '3D render of a giant head whose face slides forward on steel actuators' },
    nl: {
      name: 'Kinetische sculpturen', line: 'Werken die ademen, draaien of terugkijken.', seo: 'Kinetische en interactieve sculpturen laten maken',
      title: 'Sculpturen die bewegen.',
      intro: 'Een trage beweging is genoeg om een object tot leven te wekken. We ontwerpen vorm, mechaniek en sturing samen, met licht of sensoren als het werk op bezoekers moet reageren. Voor winkels, musea en publieke plekken.',
      uses: ['Bewegende blikvangers in winkels en etalages', 'Museum- en tentoonstellingsopstellingen', 'Kunstwerken met licht of beweging', 'Demonstratiemodellen die een werking uitleggen'],
      gets: ['Een uitgewerkt verloop van de beweging', 'Een ontwerp waarin vorm en techniek samenpassen', 'Een werkend proefstuk van de kern', 'De installatie met uitleg voor gebruik en onderhoud'],
      bring: 'Een verhaal of schets van wat er gebeurt als iemand dichterbij komt. Vermeld ruimte, stroom, netwerk, aantal bezoekers en hoe lang het moet draaien.',
      choices: 'Een werk dat elke dag draait, vraagt rustige snelheden, stille aandrijving en een veilige afstand tot bezoekers. Motoren, sensoren en licht hebben ook toegang nodig voor onderhoud. We ontwerpen luiken, kabelwegen en bescherming mee vanaf de eerste versie.',
      faq: [['Kan de installatie op ons systeem aansluiten?', 'Dat bekijken we per project. Geef door welk systeem je gebruikt en wat het moet uitwisselen.'], ['Wat als er iets stukgaat?', 'We kiezen waar mogelijk vervangbare onderdelen. Afspraken over onderhoud en ondersteuning staan in de offerte.'], ['Kan het voor een evenement van enkele dagen?', 'Ja. Een tijdelijke opstelling vraagt andere keuzes dan een vast werk. Geef de data mee zodat we de haalbaarheid kunnen nagaan.']],
    },
    fr: {
      name: 'Sculptures cinétiques', line: 'Des œuvres qui respirent, tournent ou vous regardent.', seo: 'Sculptures cinétiques et interactives sur mesure',
      title: 'Des sculptures en mouvement.',
      intro: 'Un mouvement lent suffit à donner vie à un objet. Nous concevons ensemble la forme, la mécanique et la commande, avec lumière ou capteurs si l’œuvre doit réagir aux visiteurs. Pour les boutiques, les musées et les lieux publics.',
      uses: ['Pièces animées en boutique et en vitrine', 'Dispositifs de musée et d’exposition', 'Œuvres avec lumière ou mouvement', 'Modèles de démonstration qui expliquent un fonctionnement'],
      gets: ['Un scénario de mouvement détaillé', 'Un design où forme et technique s’accordent', 'Un prototype fonctionnel du cœur du système', 'L’installation avec des consignes d’usage et d’entretien'],
      bring: 'Un récit ou un croquis de ce qui se passe quand quelqu’un s’approche. Indiquez l’espace, l’électricité, le réseau, le nombre de visiteurs et la durée de fonctionnement.',
      choices: 'Une œuvre qui tourne chaque jour demande des vitesses calmes, un entraînement silencieux et une distance sûre avec les visiteurs. Moteurs, capteurs et lumière doivent aussi rester accessibles pour l’entretien. Trappes, passages de câbles et protections sont dessinés dès la première version.',
      faq: [['L’installation peut-elle se connecter à notre système ?', 'Nous l’étudions projet par projet. Indiquez le système utilisé et les données à échanger.'], ['Et en cas de panne ?', 'Nous choisissons si possible des composants remplaçables. L’entretien et l’assistance sont fixés dans le devis.'], ['Est-ce possible pour un événement de quelques jours ?', 'Oui. Une installation temporaire demande d’autres choix qu’une œuvre permanente. Donnez les dates pour que nous vérifiions la faisabilité.']],
    },
    en: {
      name: 'Kinetic Sculptures', line: 'Works that breathe, turn or look back at you.', seo: 'Custom kinetic and interactive sculptures',
      title: 'Sculptures that move.',
      intro: 'One slow movement is enough to bring an object to life. We design form, mechanics and control together, with light or sensors if the work should respond to visitors. For stores, museums and public places.',
      uses: ['Moving centrepieces in stores and windows', 'Museum and exhibition set-ups', 'Artworks with light or movement', 'Demonstration models that explain how something works'],
      gets: ['A worked-out movement sequence', 'A design in which form and technology fit together', 'A working test piece of the core', 'The installation with guidance for use and maintenance'],
      bring: 'A story or sketch of what happens when someone comes closer. Include space, power, network, number of visitors and how long it must run.',
      choices: 'A work that runs every day needs calm speeds, a quiet drive and a safe distance to visitors. Motors, sensors and light also need access for maintenance. We design hatches, cable routes and protection from the first version.',
      faq: [['Can the installation connect to our system?', 'We look at that per project. Tell us which system you use and what it must exchange.'], ['What if something breaks?', 'Where possible we choose replaceable components. Maintenance and support are agreed in the quote.'], ['Is it possible for an event of a few days?', 'Yes. A temporary set-up calls for other choices than a permanent work. Include the dates so we can check feasibility.']],
    },
  },
};

export const sectorSlugs = ['creative', 'industry-public'] as const;
export type SectorSlug = (typeof sectorSlugs)[number];
type SectorCopy = { name: string; line: string; seo: string; title: string; intro: string; who: [string, string][]; needs: [string, string][] };
export const sectors: Record<SectorSlug, { image: string; services: ServiceSlug[] } & Record<Locale, SectorCopy>> = {
  creative: {
    image: 'big', services: ['retail-installations', 'interactive-sculptures', 'cnc-sculptures', '3d-modeling', '3d-visualisation'],
    nl: {
      name: 'Creatieve sector', line: 'Merken, retail, kunst en evenementen', seo: 'Productiepartner voor sculpturen in retail, kunst en design',
      title: 'Jij bewaakt het idee. Wij zorgen dat het blijft staan.',
      intro: 'Een sterke vorm verliest snel haar kracht als de techniek te laat komt. De studio denkt mee vanaf de schets, zodat het gemaakte werk nog steeds jouw werk is.',
      who: [['Merken en retail', 'Een centraal werk voor een flagship, etalage of pop-up dat mensen willen zien en delen.'], ['Retaildesigners en architecten', 'Jullie concept, uitgewerkt tot een maakbaar object met structuur, delen en planning.'], ['Kunstenaars', 'Van kleimodel of schets naar een sculptuur op ware grootte, met behoud van jouw keuzes.'], ['Standenbouwers en scenografen', 'Decorstukken, letters en vormen met aandacht voor transport en opbouw.'], ['Musea en galeries', 'Interactieve opstellingen, reproducties en modellen die een verhaal dragen.']],
      needs: [['Vormvrijheid', 'Organische en complexe vormen die in een klassieke werkplaats moeilijk liggen.'], ['Eén aanspreekpunt', 'Ontwerp, engineering en productie bespreek je met dezelfde persoon.'], ['Een vaste einddatum', 'Een opening of beurs verschuift niet. Geef de datum mee, dan toetsen we de haalbaarheid voor je beslist.']],
    },
    fr: {
      name: 'Secteur créatif', line: 'Marques, retail, art et événements', seo: 'Partenaire de production de sculptures pour le retail, l’art et le design',
      title: 'Vous gardez l’idée. Nous veillons à ce qu’elle tienne debout.',
      intro: 'Une forme forte perd vite son élan quand la technique arrive trop tard. Le studio réfléchit avec vous dès le croquis, pour que l’œuvre réalisée reste la vôtre.',
      who: [['Marques et retail', 'Une pièce centrale pour un flagship, une vitrine ou un pop-up, que l’on vient voir et partager.'], ['Designers retail et architectes', 'Votre concept, développé en un objet réalisable avec structure, éléments et planning.'], ['Artistes', 'Du modèle en argile ou du croquis à une sculpture grandeur réelle, dans le respect de vos choix.'], ['Standistes et scénographes', 'Décors, lettres et volumes pensés pour le transport et le montage.'], ['Musées et galeries', 'Dispositifs interactifs, reproductions et modèles qui portent un récit.']],
      needs: [['Liberté de forme', 'Des formes organiques et complexes, difficiles dans un atelier classique.'], ['Un seul interlocuteur', 'Design, ingénierie et fabrication se discutent avec la même personne.'], ['Une date ferme', 'Un vernissage ou un salon ne se déplace pas. Donnez la date et nous vérifions la faisabilité avant votre décision.']],
    },
    en: {
      name: 'Creative sector', line: 'Brands, retail, art and events', seo: 'Sculpture production partner for retail, art and design',
      title: 'You guard the idea. We make sure it stands up.',
      intro: 'A strong form quickly loses its power when the engineering comes too late. The studio thinks along from the sketch, so the finished work is still your work.',
      who: [['Brands and retail', 'A centrepiece for a flagship, window or pop-up that people want to see and share.'], ['Retail designers and architects', 'Your concept, developed into a buildable object with structure, parts and schedule.'], ['Artists', 'From clay model or sketch to a full-size sculpture, with your choices intact.'], ['Stand builders and scenographers', 'Set pieces, letters and forms designed with transport and assembly in mind.'], ['Museums and galleries', 'Interactive set-ups, reproductions and models that carry a story.']],
      needs: [['Freedom of form', 'Organic and complex shapes that are difficult in a classic workshop.'], ['One point of contact', 'You discuss design, engineering and production with the same person.'], ['A fixed end date', 'An opening or trade fair does not move. Share the date and we check feasibility before you decide.']],
    },
  },
  'industry-public': {
    image: 'cad', services: ['cad-engineering', 'reverse-engineering', 'prototyping', 'scale-models', '3d-visualisation'],
    nl: {
      name: 'Industrie en overheid', line: 'Maakbedrijven, bouw, overheid en onderwijs', seo: '3D-engineering voor industrie, bouw en overheid',
      title: 'Duidelijke tekeningen, afspraken en bestanden.',
      intro: 'Een technische dienst, architect of gemeente heeft weinig aan een mooi plaatje zonder onderbouwing. Je krijgt bestanden waarmee je organisatie verder kan, en vooraf een helder voorstel.',
      who: [['Maakbedrijven en technische diensten', 'Vervangdelen, hulpstukken en ontbrekende tekeningen.'], ['Architecten en projectontwikkelaars', 'Maquettes en beelden die een plan bespreekbaar maken.'], ['Steden, gemeenten en overheden', 'Modellen voor inspraak, onthaal en openbare ruimte.'], ['Onderwijs, onderzoek en zorg', 'Demonstratiemodellen, proefopstellingen en aangepaste hulpstukken.']],
      needs: [['Een omschreven opdracht', 'De offerte vermeldt wat je krijgt, in welk formaat en met hoeveel correctierondes.'], ['Vertrouwelijkheid', 'Bestanden via deze site zijn privé. Een geheimhoudingsovereenkomst regelen we vóór je gevoelige informatie deelt.'], ['Bestanden die blijven werken', 'Levering in uitwisselformaten, zodat je niet vastzit aan één leverancier.']],
    },
    fr: {
      name: 'Industrie et secteur public', line: 'Fabricants, construction, administrations et enseignement', seo: 'Ingénierie 3D pour l’industrie, la construction et le secteur public',
      title: 'Des plans, des accords et des fichiers clairs.',
      intro: 'Un service technique, un architecte ou une commune n’a que faire d’une belle image sans fondement. Vous recevez des fichiers utiles à votre organisation et, au préalable, une proposition claire.',
      who: [['Fabricants et services techniques', 'Pièces de remplacement, gabarits et plans manquants.'], ['Architectes et promoteurs', 'Maquettes et images qui permettent de discuter un projet.'], ['Villes, communes et administrations', 'Modèles pour la concertation, l’accueil et l’espace public.'], ['Enseignement, recherche et soins', 'Modèles de démonstration, bancs d’essai et accessoires adaptés.']],
      needs: [['Une mission décrite', 'Le devis précise ce que vous recevez, dans quel format et avec combien de corrections.'], ['Confidentialité', 'Les fichiers envoyés par ce site restent privés. Un accord de confidentialité se règle avant tout partage sensible.'], ['Des fichiers durables', 'Livraison en formats d’échange, pour ne pas dépendre d’un seul fournisseur.']],
    },
    en: {
      name: 'Industry and public sector', line: 'Manufacturing, construction, government and education', seo: '3D engineering for industry, construction and government',
      title: 'Clear drawings, agreements and files.',
      intro: 'A technical department, architect or municipality has little use for a pretty picture without substance. You get files your organisation can work with, and a clear proposal beforehand.',
      who: [['Manufacturers and technical departments', 'Replacement parts, fixtures and missing drawings.'], ['Architects and developers', 'Models and images that open up a plan for discussion.'], ['Cities, municipalities and government', 'Models for consultation, reception areas and public space.'], ['Education, research and care', 'Demonstration models, test set-ups and adapted aids.']],
      needs: [['A defined assignment', 'The quote states what you get, in which format and with how many revision rounds.'], ['Confidentiality', 'Files sent through this site are private. A non-disclosure agreement is arranged before you share anything sensitive.'], ['Files that keep working', 'Delivery in exchange formats, so you are not tied to one supplier.']],
    },
  },
};

export const homePath = (l: Locale) => (l === 'en' ? '/' : '/' + l);
export const servicePath = (l: Locale, slug: string) => ({ en: '/services/', nl: '/nl/diensten/', fr: '/fr/services/' })[l] + slug;
export const sectorPath = (l: Locale, slug: string) => ({ en: '/sectors/', nl: '/nl/sectoren/', fr: '/fr/secteurs/' })[l] + slug;
export const quotePath = (l: Locale, slug = '') => ({ en: '/quote', nl: '/nl/offerte', fr: '/fr/devis' })[l] + (slug ? '?service=' + slug : '');
export const isService = (s: string): s is ServiceSlug => (serviceSlugs as readonly string[]).includes(s);
export const isSector = (s: string): s is SectorSlug => (sectorSlugs as readonly string[]).includes(s);
