# Connect your phone to website conversations

Use **two distinct numbers**:

- Relay: a separate number enabled on the official WhatsApp Business Platform through Twilio (`TWILIO_SENDER`).
- Dries: **+32472276809** (`OWNER_WHATSAPP`), the receiving number in your existing WhatsApp app.

The application never selects a recipient from AI output or visitor input. Notifications always go to the configured owner number. All website projects appear in one native WhatsApp conversation with the relay; project codes identify the separate website conversations.

## Account setup

1. Create/use your Twilio account, connect a Meta Business Portfolio and WhatsApp Business Account, complete applicable verification and register a separate sender through Twilio WhatsApp Self Sign-up. Do not register Dries's existing receiving number as this relay.
2. Store the Account SID and Auth Token as server-only values. Mark the token as a secret. Set `TWILIO_SENDER` in E.164 form without the `whatsapp:` prefix; the server adds that prefix. Set `OWNER_WHATSAPP=+32472276809`.
3. Obtain and record Dries's explicit opt-in to notifications from this relay, then set `OWNER_OPT_IN=true`. A website visitor typing does not open a WhatsApp service window with Dries.
4. Create and approve a Twilio Content Template, save its Content SID in `TWILIO_CONTENT_SID`. Use three string variables, matching this template contract:

   ```text
   MAKE IT BIG project {{1}}
   Project update: {{2}}
   Review the private brief: {{3}}
   Reply to this notification, or start your reply with #{{1}}.
   ```

   Variable 1 is the project code, variable 2 is a compact summary/update (single line, up to 900 characters), variable 3 is the protected owner-console URL. Provide realistic samples when submitting for approval. Meta determines the template category and approval; do not assume the template has been approved. If variable-length content requires adjustments during approval, preserve these three variables or update `relay.ts` together with the template.

5. Set the sender's incoming webhook to **POST `https://YOUR-ORIGIN/api/whatsapp/inbound`**. The website sends a per-notification status callback URL `https://YOUR-ORIGIN/api/whatsapp/status?id=...` automatically. Keep `PUBLIC_ORIGIN` exactly aligned with these HTTPS URLs, including any deployment hostname. Signature validation uses this trusted origin, not forwarded host headers.
6. Confirm these URLs are reachable by Twilio without interactive site sign-in. The delivered preview is private; making external webhooks reachable is a remaining production rollout step.
7. Send a message from Dries's receiving WhatsApp to the relay. This opens Dries's 24-hour window and records the timestamp after signature/sender validation. An unscoped message gets routing help rather than being assigned to a visitor. Beyond that window, the application uses the approved content template; inside it, it sends a compact free-form notification.

## Answer a website visitor

Use WhatsApp's **Reply** gesture on the specific lead/update notification, then type your response. Twilio's `OriginalRepliedMessageSid` is mapped to its stored website conversation. The reply appears as **Dries · MAKE IT BIG**, and AI replies are paused.

If native reply metadata is missing or expired, start with the exact code:

```text
#MIB-A1B2C3D4 Thanks for the sketch. Will the sculpture be indoors?
```

Only replace the example code with the code shown in the real notification. Never reply without context and assume the latest visitor will receive it. Native reply metadata is only available for qualifying replies to messages from the previous seven days. If metadata and the typed code disagree, the message is quarantined for review. Expired/closed projects are not routed.

The implemented inbound handoff supports **text replies**. For media from Dries, use the owner view to discuss the file; inbound WhatsApp media forwarding is not implemented. Uploaded visitor references remain behind owner authentication rather than becoming public WhatsApp media URLs.

## Operations

- `/owner` lists transcripts, references, notifications and unrouted replies. The owner can pause AI and reply directly to the website.
- `accepted` means API acceptance. `delivered` or `read` appears only following a signed provider status event. Out-of-order lower statuses do not downgrade delivered/read records.
- `failed` / `unavailable`: correct configuration or provider rejection, then click Retry notification.
- `uncertain`: inspect the Twilio message log before retrying. The API call may have succeeded despite a timeout. Find the matching project/timestamp, reconcile its SID/status and never blindly resend. The UI deliberately disables retry for ambiguous outcomes.
- A notification left in `sending` after an interrupted server process also needs provider-log reconciliation; do not assume it failed.
- Duplicate incoming webhook IDs cannot create repeated human messages. Replies without a code/context are recorded under Replies needing routing and receive a short routing instruction in WhatsApp.
- On the website, visitors can minimize, refresh or reconnect and receive persisted replies within their session's 7-day access period.
- Run the documented daily retention cleanup. Configure provider alerts and review failed deliveries as part of studio operations.

## Costs and final live check

Budget for the separate number (if rented), Twilio messaging charges, applicable Meta template-message charges, OpenAI usage and hosting/storage. Charges depend on destination, message type and account. No paid account, number purchase, template submission or subscription was performed here.

After setup, test two independent browsers. Hand off both, reply to one using native Reply and the other using its project code. Verify each response appears only in its original browser and the assistant stays paused. Inspect real status callbacks, a closed service window/template notification, duplicate callback behavior, failure recovery and reconnects. These live checks remain outstanding.

References checked during implementation:

- [Twilio WhatsApp API overview, opt-in and service window](https://www.twilio.com/docs/whatsapp/api)
- [Incoming webhook parameters and reply context](https://www.twilio.com/docs/messaging/guides/webhook-request)
- [Official webhook signature validation](https://www.twilio.com/docs/usage/security)
- [Twilio WhatsApp pricing](https://www.twilio.com/en-us/whatsapp/pricing)
- [OpenAI response streaming](https://developers.openai.com/api/docs/guides/streaming-responses)

The secondary `wa.me` link opens a draft to Dries's existing number. The visitor must send that draft in WhatsApp; that separate conversation does not relay replies into the website.
