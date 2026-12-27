# Client acquisition setup

## Implemented

- Eleven service pages and three sector pages in Dutch, French and English, linked from the homepage. Each has its own title, description, share image, canonical address and language alternates.
- Service area set to Belgium, the Netherlands and Luxembourg.
- Quote requests with required name, service, description and email or phone; optional deadline and private reference files.
- Private D1 enquiry storage and the owner dashboard pipeline: new, qualified, quoted, won, lost. Counts show current stages, not cumulative historical conversions.
- Campaign attribution: `utm_source` and `utm_campaign` are preserved for the browser session and stored with the first submission. No advertising pixels or third-party analytics are installed.
- Ranst studio address, service metadata, language alternatives, Service/LocalBusiness structured data, sitemap and robots routes.

## Operating the inbox

Open `/owner` with the existing owner access key. Review quote enquiries, open their files and follow up using the visitor's email or phone. Update the stage after qualification, quoting and the client's decision. There is no automatic email or WhatsApp notification service connected. The visitor can separately choose to send a WhatsApp draft to Dries.

Submitted enquiries and attached files are retained for follow-up. Anonymous expired conversations remain eligible for cleanup; submitted enquiries are excluded. The owner can remove a project and its files using the authenticated project-deletion action when a visitor requests deletion or retention is no longer necessary. Browser access still expires after seven days.

## Needed before a public marketing launch

1. Real project evidence: photos you have permission to publish, project title, year, materials, dimensions, your contribution and results. Personal demonstrations count when clearly labeled. The site currently shows illustrative renders, not a completed-project portfolio.
2. Choose your own domain. The studio address is Ter Stratenweg 29, 2520 Ranst, Belgium. Delivery, installation and visits are by agreement. No machine capacity, guaranteed material list or turnaround is invented.
3. Connect the domain, update `siteOrigin` in `lib/services.ts` and the server `PUBLIC_ORIGIN`, and explicitly enable public access. The existing Sites site is private: search engines cannot index a login-protected website.
4. Verify the domain in Google Search Console and submit `/sitemap.xml`. Create an eligible Google Business Profile with accurate location/visiting arrangements, services and real photographs. Account verification and business eligibility are owner tasks.
5. Add real customer reviews after projects. Keep project outcomes and new evidence current.
6. Only then test a small, explicitly approved search advertising budget. Use separate campaigns for services and matching service landing pages. Tag links with `utm_source` and `utm_campaign`; judge cost per qualified enquiry and won project, not traffic alone.

Helpful primary guidance: [Google local ranking](https://support.google.com/business/answer/7091?hl=en), [Google indexing requirements](https://developers.google.com/search/docs/essentials/technical).

## Deployment

Apply the new D1 migration with the application release. No credentials, uploaded client files or local database state belong in Git. Existing migrations are immutable. Build with the Sites build helper, then package and publish only to the intended audience. GitHub source publication does not itself update the hosted website.
