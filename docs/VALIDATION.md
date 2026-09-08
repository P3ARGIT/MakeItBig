# Validation record

## Completed

- TypeScript check and production build passed, including after upgrading vulnerable runtime dependencies.
- Local integration test (`tests/journey.mjs`) passed with two separate visitor session cookies: explicit submit, streaming simulated answer, persistence on refresh, private PDF upload and denied access from the other session.
- Two handoffs generated distinct project labels and simulated provider IDs. Native-reply mapping and explicit project-code fallback routed to the correct visitor. Duplicate webhook IDs created one human reply. Missing and conflicting reply context was rejected.
- Owner replies/takeover paused AI. A takeover while an answer was streaming prevented persistence of the interrupted assistant answer.
- Simulated failed notification appeared in the owner queue and was explicitly retried.
- Owner authentication, cross-origin request rejection and invalid webhook signatures were exercised. A correctly signed synthetic Twilio webhook (local test credentials only) reached its intended browser conversation.
- Desktop hero, open chat and 390px phone layouts were visually inspected. The supplied image is clean, and mobile artwork was corrected to show both robot and sculpture. The light contact button contrast was corrected.
- Hero typography now caps its size using both viewport height and width. Suggestion chips and hero footer use normal document flow with reserved vertical space, addressing the user's overlap report.
- The final spacing check measured 68px between chips and footer at 1920×910, 64px at 1366×768 and 48px at 390×844, with no horizontal overflow. The phone composer remained inside the first 844px viewport. A typed ampersand was correctly URL-encoded in the WhatsApp draft to the configured personal number.
- The imperative WebMCP `stage_project_idea` tool registered with its documented schema, staged a valid idea without sending it, and intentionally rejected a number instead of a string.

## Scope of the checks

The integration tests are simulations and synthetic signed webhook requests, not live OpenAI or Twilio service tests. The user does not have a Twilio account yet. No WhatsApp message was sent to their personal number during testing.

Direct WhatsApp mode opens a URL-encoded draft addressed to +32472276809. Actual delivery requires the visitor to press Send in WhatsApp. Website replies are not relayed in this mode. The website preserves the text rather than claiming delivery.

The phone layout was checked with a responsive viewport. A physical iPhone/Android on-screen keyboard was not available for testing; the chat uses VisualViewport height and a mobile modal sheet, but real-device keyboard behavior remains a device check.

## Before activating automatic forwarding

Complete the account, sender, opt-in, template, reachable webhook and credential steps in `WHATSAPP.md`. Verify live AI availability and real WhatsApp sent/delivered callbacks, native Reply metadata and a notification outside Dries's 24-hour window. Configure daily retention cleanup and owner operations. Never enable simulated delivery in production.

The original YouTube animation reference could not be loaded; the implementation follows the written interaction brief.

## Guided workflow and visual update — 8 September 2026

The default hero now opens a deterministic project assistant, with mandatory service selection (including Interactive Sculptures), description, finish and optional private files. It requires neither OpenAI nor Twilio credentials. WhatsApp is a separate action carrying the collected brief as a draft; visitors press Send there and attach files separately.

Meetings reserve unique 30-minute slots on this website, every day at hourly starts from 08:00 to 23:00 Europe/Brussels. DST conversion, out-of-hours rejection, consent, two simultaneous visitors competing for one slot, retry idempotency, private calendar downloads and upload isolation passed in `tests/workflow.mjs`. Appointments appear in the protected owner studio. External calendar synchronization and email invitations remain unconnected; the UI states this. Retention cleanup preserves booked projects through seven days after the meeting.

Browser checks: completed service, description, finish and optional-file steps; restored a saved brief; selected a date in the mobile calendar and booked a local test appointment; verified the WhatsApp URL includes the description, finish, meeting and contact. No external message or invitation was sent. Desktop 1920x910 and mobile 390x844 were inspected. The robot has headroom, the footer retains its 72px bottom inset, and a 115px radial feathered hover mask reveals the supplied end-frame sculpture. Mouse parallax amplitudes increased from 5/3 to 6.5/3.9, with motion disabled for reduced-motion preferences and small touch layouts.

TypeScript and targeted lint for the new workflow and artwork components pass. Whole-repository lint still reports pre-existing scaffold and legacy component issues; it is not reported as passing.
