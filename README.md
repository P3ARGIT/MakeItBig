# MAKE IT BIG

Website of a production partner for monumental sculptures, retail installations and technical 3D work in the Benelux, in Dutch, French and English, and machine-assisted translations in 27 more languages. Built with React, TypeScript and Vinext (Next.js-compatible routing), Cloudflare D1 and private R2 storage. It has eleven service pages, three sector pages (marketing agencies first), a rotatable 3D model (three.js), a guided project assistant, private reference uploads, website-managed meeting bookings and a direct WhatsApp draft. The optional legacy Twilio relay is not configured.

## Local development

Use Node 22.13 or newer and npm.

```powershell
npm ci
Copy-Item .env.example .dev.vars
# Edit .dev.vars: DEV_SIMULATOR=false and a local OWNER_ACCESS_KEY of 32+ characters.
npx wrangler d1 migrations apply DB --local --config wrangler.local.json
npm run dev
```

Open http://localhost:3000. The local database and files live in `.wrangler/state`; they survive refreshes and restarts. `.dev.vars` is ignored by Git. Restart the development server after changing it.

The explicitly labeled simulator only runs when both `import.meta.env.DEV` and `DEV_SIMULATOR=true`. Production builds always disable it. No simulated delivery or assistant reply is presented as a live service. Missing credentials preserve submitted messages and show a recovery option.

Open `/owner`, enter the local owner key and select a project to read transcripts, download references, pause the assistant or reply as Dries. The simulator panel lets you test a native replied-to ID, a project code or failed sends. This is a local test surface, not an actual WhatsApp inbox.

## Configuration and editing

| Location | Purpose |
| --- | --- |
| `lib/languages.ts` | The 30 languages: name, flag, direction, and `reviewed`, which lets search engines list a language |
| `lib/paths.ts` | Slugs and the address of every page in every language, with a sector's own word in Dutch and French |
| `lib/copy.ts` | All text in one language, for server components |
| `lib/services.ts` | Services and sectors in Dutch, French and English |
| `lib/site-copy.ts` | Homepage, navigation, privacy and shared copy in Dutch, French and English |
| `lib/i18n/<code>.json` | The same text in the 27 translated languages; `node tests/languages.mjs` finds missing and extra keys |
| `lib/assistant-copy.ts`, `lib/quote-copy.ts` | Copy of the project assistant and quote form |
| `lib/seo.ts` | Titles (60 characters), descriptions (155), language alternates, share images and structured data; `node tests/seo.mjs` checks them |
| `app/sitemap.ts` | Pages for search engines. Set `changed` by hand when text or images really change |
| `components/home-page.tsx`, `service-page.tsx`, `sector-page.tsx` | Page layouts |
| `components/language-menu.tsx`, `app/language.css` | The flag in the bar and the sheet with all languages |
| `lib/gaze.ts` | How each eye looks around by itself: rests, quick jumps, small drifts and blinks |
| `components/form-viewer.tsx`, `lib/form-scene.ts` | Rotatable 3D model |
| `app/site.css`, `app/assistant.css` | Styles of the public site, and of the assistant and owner studio |
| `app/feel.css`, `lib/closed-room.ts` | Press states, contrast and transparency settings; the phone menu that closes off the page behind it |
| `lib/frames.ts` | Plays a rendered sequence on scroll: loads when near, a few frames first, the rest after the eyes |
| `components/stage.tsx`, `lib/film.ts`, `lib/moves.json` | The moving part of every picture: a canvas exactly over the still. Four ways to play it: `hero`, `step`, `turn`, `card`. The film is found by image name |
| `app/scroll.css`, `lib/scene.ts` | Scroll scenes: `--p` (pinned), `--in` and `--out` drive the styles, one animation frame for all |
| `app/type.css`, `lib/type-motion.ts`, `components/headline.tsx` | Headlines that grow from the narrowest to the widest cut of the font; `--big` is the amount |
| `scripts/visuals/` | Blender source of every render: `giants.py` for the sculptures, `render.py` for the technical objects, `publish.py` for the web images |
| `lib/eye-wall.ts`, `lib/form-scene.ts` | Live WebGL scenes on the homepage: the eyes and the 3D head |
| `components/arm.tsx`, `lib/arm-play.ts` | The arm on the homepage: `arm-wave.ts` keeps one number per lamp, `arm-light.ts` draws them (WebGL), `arm-sound.ts` plays them (Web Audio, only after a tap). `lib/arm.json` holds the place of every lamp |
| `lib/content.ts` | Service list for the optional AI assistant |
| `components/project-chat.tsx` | Composer, streaming, uploads, summary and handoff |
| `lib/server/knowledge.ts` | Editable company knowledge and server-only AI instructions |
| `lib/server/ai.ts` | OpenAI Responses streaming provider |
| `lib/server/relay.ts` | Twilio notifications, validation and exact reply routing |
| `lib/server/store.ts` | Prepared D1 queries and conversation snapshots |
| `lib/server/security.ts` | Session isolation, owner authorization and request limits |
| `lib/server/headers.ts`, `proxy.ts` | Security headers and the script policy of every page |
| `lib/server/notify.ts` | Optional notice to Dries of a new request or booking |
| `components/privacy-page.tsx` | Privacy page; the gaps in yellow are for Dries |
| `lib/server/uploads.ts` | Private upload validation and storage |
| `db/schema.ts`, `drizzle/` | Schema and generated migrations |
| `app/owner/page.tsx` | Protected owner console |
| `public/assets/` | Clean image plus responsive WebP sizes |
| `docs/WHATSAPP.md` | Account setup, template and routing instructions |
| `docs/VALIDATION.md` | Test coverage and remaining live checks |

`docs/ASSETS.md` describes every image. The earlier robot artwork is kept in `public/assets` but no longer shown. The renders in `public/visuals` are our own illustrations (partly based on CC0 scans), and the footer says so. There are no invented client facts or statistics. The font is Archivo (SIL Open Font License), served through `next/font`.

A translated language is hidden from search engines (`noindex`) until a native speaker has read it and `reviewed` is set to `true` in `lib/languages.ts`.

## Live deployment

The `.openai/hosting.json` file identifies this private Sites project and declares logical D1/R2 bindings. Sites provisions the resources and applies generated migrations. The Worker entry is `dist/server/index.js`; runtime configuration is managed separately as Sites environment values.

1. Set `PUBLIC_ORIGIN` to the exact HTTPS site origin, with no trailing slash.
2. Set a strong random `OWNER_ACCESS_KEY` (at least 32 ASCII characters). Never use the local test key in production. It protects every owner API operation; the key is retained only in owner-page memory. A generated production key, when configured for this deliverable, is saved in ignored `.env.production.local` on this computer.
3. Configure `OPENAI_API_KEY` as a secret and `OPENAI_MODEL` with a Responses-compatible model available to your OpenAI project. The OpenAI Developers key-setup plugin is not installed here. Install/enable it for guided setup, or set your own existing API key as a Sites secret. Do not paste credentials in chat. Set provider spend limits in your OpenAI project.
4. Follow `docs/WHATSAPP.md` for the distinct relay sender, credentials, opt-in and approved template.
5. Run `npx tsc --noEmit`, `npm run build`, then save and deploy the validated version through Sites. Keep the private audience until you deliberately choose public access.
6. Twilio cannot call a site protected by an interactive owner-only sign-in gate. Before real webhook activation, the webhook URLs must be reachable by Twilio over public HTTPS, with the application signature validation left enabled. Publish the site publicly only when you are ready, or deploy this same Worker to a separately reachable production origin. Never put a sign-in bypass token in webhook URLs.
7. Run a daily authenticated `POST /api/owner/purge` to delete expired sessions, their private files, old webhook records and rate-limit buckets. It requires the owner bearer key and an `Origin` equal to `PUBLIC_ORIGIN`. Schedule this in your infrastructure; no external scheduler has been configured here. Browser access expires after 7 days regardless of cleanup. Until scheduled, use the owner purge endpoint manually. Provider-side retention is governed by your Twilio/Meta/OpenAI settings.

No live AI requests or WhatsApp messages have been sent during implementation. Since the owner does not yet have Twilio, the current default is direct WhatsApp: type an idea and use the arrow to open an addressed draft to +32472276809. The visitor presses Send inside WhatsApp. The draft is retained on the website; nothing is silently forwarded. References can be attached in WhatsApp. Enabling a real assistant/relay switches the composer back to the website conversation workflow. The optional development simulator is disabled in the current local preview.

## Conversation and routing guarantees

`AI_ACTIVE → HANDOFF_PENDING → HUMAN_ACTIVE → CLOSED`. A handoff changes state atomically and clears the generation lease. Every AI delta checks the current state and final persistence is conditional on the same generation lease. Owner takeover and a correctly routed WhatsApp reply pause AI. Human presence is shown only after takeover/reply.

A random 256-bit HttpOnly, SameSite=Strict session cookie authorizes browser access (Secure on HTTPS). Only its SHA-256 hash is stored. Project codes are display labels, never credentials. Prepared statements, CSRF origin checks, bounded inputs, per-session request limits and IP-based session creation limits protect the endpoints. In production, Cloudflare's trusted client IP header should remain the only IP input. If deploying elsewhere, add equivalent edge rate limiting; the local fallback intentionally shares one bucket.

The browser receives persisted snapshots over authenticated, reconnecting SSE. React renders messages as plain text. Reference files are private downloads, never executable inline previews. PNG/JPG/PDF/STL/OBJ are accepted, 10 MB each and 10 per project; basic signatures are checked. This is not malware scanning or geometry analysis. The AI receives submitted text and attachment names only. Add an actual document/vision/geometry pipeline before claiming file-content analysis.

New requests and bookings can be announced on a phone. Set the secret `NOTIFY_WEBHOOK_URL` to an ntfy topic (`https://ntfy.sh/<long random name>`), or to a Discord, Slack or Telegram webhook address, then press "Send a test notice" in `/owner`. The notice only holds the project code, the service or the time, and the address of `/owner`. Without the secret nothing is sent. Every request is in `/owner` whether or not the notice arrives; that page shows when the last one failed.

The notification outbox persists failures. Atomic claims prevent concurrent sends. Provider acceptance never means delivery: only signed delivered/read callbacks do. A timeout or ambiguous server error becomes `uncertain`; the owner must check Twilio logs before any retry, avoiding blind duplicates. Failed and unavailable sends can be explicitly retried. Inbound provider IDs are deduplicated and missing/conflicting reply context is never guessed.

## Checks

```powershell
npx tsc --noEmit
npm run build
node tests/languages.mjs
node tests/seo.mjs
node tests/quotes.mjs
node tests/workflow.mjs
node tests/security.mjs
node tests/journey.mjs
```

The journey test requires a running **local simulator** and local test-only Twilio fields in `.dev.vars`: `TWILIO_ACCOUNT_SID=AC00000000000000000000000000000000`, `TWILIO_AUTH_TOKEN=local-test-auth-token-only`, `TWILIO_SENDER=+15005550006`, `OWNER_OPT_IN=false`. It uses these to sign synthetic webhook requests; it never contacts Twilio. It creates disposable test conversations. Repeated runs may reach the intentional limit of 30 new sessions an hour per address; use an isolated local database for repeated CI runs.

The video reference could not be loaded. The typing interaction follows the written requirements; no claim is made about inspecting that video's animation.

## Current project assistant

Visitors select a service, describe the project, choose a finish and optionally upload files. No AI API or Twilio account is required. After the brief, they can reserve a 30-minute appointment at an available hourly start from 08:00 through 23:00 Europe/Brussels. The database atomically prevents duplicate slots and the owner studio lists bookings. A private ICS download lets visitors add the appointment to their own calendar; there is no automatic calendar synchronization, email invitation, call link or WhatsApp notification. Visitors can send the brief to Dries using the separate WhatsApp link.

Run `node tests/workflow.mjs` against the local development server for the guided workflow, private files and booking checks. This creates explicitly labeled local test projects. The older `tests/journey.mjs` exercises the optional relay with DEV_SIMULATOR=true.
