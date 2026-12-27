import type { SourceLocale } from './languages';

const nl = {
  service: 'Waar gaat het over?', choose: 'Kies een dienst', describe: 'Beschrijf je project', example: 'Wat wil je maken? Vermeld maten, aantal, materiaal en afwerking als je die weet.',
  name: 'Je naam', organisation: 'Organisatie', email: 'E-mailadres', phone: 'Telefoonnummer', contactNote: 'Vul minstens een e-mailadres of telefoonnummer in, zodat Dries kan antwoorden.', location: 'Projectlocatie', locationExample: 'Gent, Rotterdam, Luxemburg…', deadline: 'Deadline', deadlineExample: 'Een datum, of nog flexibel', optional: 'optioneel',
  files: 'Bestanden', fileNote: 'JPG, PNG, PDF, STL of OBJ. Tot 10 bestanden van elk 10 MB.', attached: 'Al toegevoegd aan dit project', consent: 'Dries mag mijn gegevens, briefing en bestanden gebruiken om dit project te bespreken. Ik kan altijd vragen om ze te verwijderen.', privacy: 'Privacy',
  send: 'Aanvraag versturen', sending: 'Bezig met versturen…', noObligation: 'Een aanvraag is vrijblijvend.', needContact: 'Vul je e-mailadres of telefoonnummer in.', tooMany: 'Je kunt maximaal 10 bestanden per project toevoegen.', tooLarge: 'Elk bestand moet tussen 1 byte en 10 MB groot zijn.', failed: 'Je aanvraag kon niet verstuurd worden. Probeer het opnieuw of stuur Dries een bericht via WhatsApp.',
  savedTitle: 'Je aanvraag is binnen.', savedText: 'Dries kan je aanvraag en bestanden bekijken. Sneller contact? Open WhatsApp en verstuur het klaargezette bericht. Dit is nog geen prijsopgave of productiebevestiging.', reference: 'Je referentie', whatsapp: 'Stuur ook via WhatsApp', home: 'Terug naar de website', hello: 'Hallo Dries, mijn projectreferentie is', finish: 'Afwerking',
};
export type QuoteCopy = typeof nl;

const fr: QuoteCopy = {
  service: 'De quoi s’agit-il ?', choose: 'Choisissez un service', describe: 'Décrivez votre projet', example: 'Que voulez-vous fabriquer ? Indiquez dimensions, quantité, matériau et finition si vous les connaissez.',
  name: 'Votre nom', organisation: 'Organisation', email: 'Adresse e-mail', phone: 'Numéro de téléphone', contactNote: 'Indiquez au moins un e-mail ou un numéro de téléphone pour que Dries puisse répondre.', location: 'Lieu du projet', locationExample: 'Liège, Luxembourg, Rotterdam…', deadline: 'Échéance', deadlineExample: 'Une date, ou encore flexible', optional: 'facultatif',
  files: 'Fichiers', fileNote: 'JPG, PNG, PDF, STL ou OBJ. Jusqu’à 10 fichiers de 10 Mo chacun.', attached: 'Déjà joints à ce projet', consent: 'Dries peut utiliser mes coordonnées, ma description et mes fichiers pour discuter de ce projet. Je peux demander leur suppression à tout moment.', privacy: 'Confidentialité',
  send: 'Envoyer la demande', sending: 'Envoi en cours…', noObligation: 'Une demande ne vous engage à rien.', needContact: 'Indiquez votre e-mail ou votre numéro de téléphone.', tooMany: 'Vous pouvez joindre 10 fichiers maximum par projet.', tooLarge: 'Chaque fichier doit faire entre 1 octet et 10 Mo.', failed: 'Votre demande n’a pas pu être envoyée. Réessayez ou écrivez à Dries sur WhatsApp.',
  savedTitle: 'Votre demande est arrivée.', savedText: 'Dries peut consulter votre demande et vos fichiers. Pour un contact plus rapide, ouvrez WhatsApp et envoyez le message préparé. Ceci n’est pas encore un devis ni une confirmation de fabrication.', reference: 'Votre référence', whatsapp: 'Envoyer aussi par WhatsApp', home: 'Retour au site', hello: 'Bonjour Dries, ma référence de projet est', finish: 'Finition',
};
const en: QuoteCopy = {
  service: 'What is it about?', choose: 'Choose a service', describe: 'Describe your project', example: 'What do you want to make? Include dimensions, quantity, material and finish if you know them.',
  name: 'Your name', organisation: 'Organisation', email: 'Email address', phone: 'Phone number', contactNote: 'Fill in at least an email address or phone number so Dries can reply.', location: 'Project location', locationExample: 'Ghent, Rotterdam, Luxembourg…', deadline: 'Deadline', deadlineExample: 'A date, or still flexible', optional: 'optional',
  files: 'Files', fileNote: 'JPG, PNG, PDF, STL or OBJ. Up to 10 files of 10 MB each.', attached: 'Already attached to this project', consent: 'Dries may use my details, brief and files to discuss this project. I can ask for their removal at any time.', privacy: 'Privacy',
  send: 'Send request', sending: 'Sending…', noObligation: 'A request commits you to nothing.', needContact: 'Fill in your email or phone number.', tooMany: 'You can add up to 10 files per project.', tooLarge: 'Each file must be between 1 byte and 10 MB.', failed: 'Your request could not be sent. Try again or message Dries on WhatsApp.',
  savedTitle: 'Your request has arrived.', savedText: 'Dries can review your request and files. For a quicker reply, open WhatsApp and send the prepared message. This is not yet a price or a production confirmation.', reference: 'Your reference', whatsapp: 'Send on WhatsApp too', home: 'Back to the website', hello: 'Hi Dries, my project reference is', finish: 'Finish',
};
export const quoteCopy: Record<SourceLocale, QuoteCopy> = { nl, fr, en };
