# De website online zetten

Je doet dit één keer, in ongeveer een kwartier. Daarna gaat elke goedgekeurde wijziging vanzelf online. De site komt op jouw eigen account bij Cloudflare, een bedrijf dat websites aanbiedt. Starten is gratis.

1. **Maak een account bij Cloudflare** op <https://dash.cloudflare.com/sign-up>. Klik daarna op de link in de mail die je krijgt, anders werkt de rest niet.
2. **Maak de sleutel waarmee GitHub de site mag plaatsen.** Open [deze link](https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22workers_scripts%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22d1%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22workers_r2%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22workers_routes%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%5D&accountId=*&zoneId=all&name=MakeItBig%20GitHub); de rechten zijn dan al ingevuld. Kies **Continue to summary** en **Create Token**. Laat het venster open: je ziet de sleutel maar één keer.
3. **Geef die sleutel aan GitHub.** Open <https://github.com/P3ARGIT/MakeItBig/settings/secrets/actions/new>. Vul bij *Name* `CLOUDFLARE_API_TOKEN` in, plak de sleutel bij *Secret* en klik op **Add secret**.
4. **Zoek je accountnummer.** Open <https://dash.cloudflare.com/?to=/:account/workers-and-pages>. Kopieer rechts de **Account ID**, een rij van 32 letters en cijfers.
5. **Geef ook dat nummer aan GitHub**, via dezelfde pagina als in stap 3. De naam is nu `CLOUDFLARE_ACCOUNT_ID`.
6. **Kies je eigen sleutel voor `/owner`**, de pagina met je aanvragen en afspraken. Laat je wachtwoordbeheerder een wachtwoord van 40 tekens maken, zonder spaties, en bewaar het daar. Zet het ook in GitHub, met de naam `OWNER_ACCESS_KEY`. Zonder deze sleutel werkt de site wel, maar blijft `/owner` op slot en worden oude projecten niet opgeruimd.
7. **Zet de site online.** Open <https://github.com/P3ARGIT/MakeItBig/pull/1> en klik op **Merge pull request**. Is dat al gebeurd? Open dan <https://github.com/P3ARGIT/MakeItBig/actions/workflows/deploy.yml> en klik twee keer op **Run workflow**.
8. **Wacht ongeveer tien minuten** en open op die laatste pagina de bovenste regel. Bij een groen vinkje staat het adres van je site erbij.

Stuur de sleutels nooit door in een chat of mail. Ze horen alleen in GitHub en in je wachtwoordbeheerder.

## Als er iets misgaat

Open <https://github.com/P3ARGIT/MakeItBig/actions/workflows/deploy.yml>, klik op **Run workflow**, kies **go back to the previous version** en klik op de groene knop. Binnen enkele minuten staat de vorige versie terug. Aanvragen en afspraken blijven bewaard.

## Bestanden laten meesturen

Bezoekers kunnen pas foto's en tekeningen toevoegen als de opslag van Cloudflare (R2) aan staat. Daarvoor vraagt Cloudflare een betaalkaart. De eerste 10 GB per maand is gratis; daarboven betaal je per gebruik. Zet R2 aan op <https://dash.cloudflare.com/?to=/:account/r2/overview> en doe daarna **Run workflow** zoals in stap 7. Zonder R2 werkt de rest van de site gewoon.

## Een eigen domeinnaam

1. Open <https://dash.cloudflare.com/>, klik op **Add a domain**, vul je domein in en volg de uitleg over de *nameservers*. Wacht tot het domein op **Active** staat.
2. Open <https://github.com/P3ARGIT/MakeItBig/settings/variables/actions/new>. De naam is `SITE_DOMAIN`, de waarde is je domein, bijvoorbeeld `voorbeeld.be`.
3. Doe **Run workflow** zoals in stap 7. Het eerste adres blijft ook werken.

## Kosten

Het gratis pakket van Cloudflare geeft elke pagina weinig rekentijd. Zie je op de site *Error 1102*, dan is dat te krap. Het betaalde pakket (Workers Paid, vanaf 5 dollar per maand) lost dat op: <https://dash.cloudflare.com/?to=/:account/workers/plans>.

---

# Technical part

**Token permissions**, if the link in step 2 does not fill them in: Account > Workers Scripts > Edit, D1 > Edit, Workers R2 Storage > Edit, Account Settings > Read; Zone > Workers Routes > Edit.

| File | Does |
| --- | --- |
| `.github/workflows/ci.yml` | Types, languages, build, pages and forms, on every pull request and before every deployment. No secrets |
| `.github/workflows/deploy.yml` | Push to `main` or by hand. Without the two Cloudflare secrets it stops with a notice, not with an error |
| `wrangler.json` | Name, bindings, compatibility date and the daily clean-up (03:17 UTC). The build copies it to `dist/server/wrangler.json` |
| `scripts/deploy/prepare.mjs` | Makes the D1 database, the R2 bucket (both in the EU) and the workers.dev name if they do not exist, and works out the address |
| `scripts/deploy/config.mjs` | Puts the real database, address and domain in `dist/server/wrangler.json` and collects the secrets that are set |
| `scripts/deploy/smoke.mjs` | Waits until the new version answers, then checks the main pages, the database and the owner lock |
| `worker.ts` | The site plus the daily clean-up, which calls `/api/owner/purge` inside the Worker and needs `OWNER_ACCESS_KEY` |

- **Address.** `SITE_DOMAIN` decides it, otherwise it is the workers.dev address. The build writes it into server and browser code as `NEXT_PUBLIC_SITE_ORIGIN` (`siteOrigin` in `lib/paths.ts`); the Worker gets the same value as `PUBLIC_ORIGIN`. For `www`, add a redirect rule in Cloudflare.
- **Optional secrets**, passed on when they exist in GitHub: `OPENAI_API_KEY`, `OPENAI_MODEL`, `OWNER_WHATSAPP`, `OWNER_OPT_IN` and the four `TWILIO_` values from `docs/WHATSAPP.md`. Removing one in GitHub does not remove it from Cloudflare: use `npx wrangler secret delete NAME`.
- **Going back** restores the code, not the database. Migrations run before the new code, so keep them compatible with the previous version: add first, remove in a later deployment. The database itself can go back in time with `npx wrangler d1 time-travel`. Going back twice returns to the newest version.
- **What is live?** `/version.txt` holds the commit.
- **By hand**, with the two Cloudflare variables set: run the steps of the `deploy` job in `deploy.yml` in the same order.
