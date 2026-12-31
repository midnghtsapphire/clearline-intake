# ClearLine hosting, Twilio credit request, and phone setup

Prepared December 30, 2026 (MT). Sources: [hackathon overview](https://twilio.devpost.com/), [official rules](https://twilio.devpost.com/rules), [resources](https://twilio.devpost.com/resources), and [FAQ](https://twilio.devpost.com/details/faqs), checked December 30, 2026.

- Submission deadline: January 25, 2027, 6:00 PM MT.
- Free $25 credit request deadline: January 22, 2027, 1:00 PM MT.
- No promo request, registration, purchase, or submission has been made as part of this preparation.

## Current temporary host

- Browser demo: https://fellow-payment-dreams-preventing.trycloudflare.com/
- Twilio voice webhook: `https://fellow-payment-dreams-preventing.trycloudflare.com/voice` (HTTP POST)
- ConversationRelay WebSocket: `wss://fellow-payment-dreams-preventing.trycloudflare.com/ws`
- Completion callback, returned automatically in TwiML: `https://fellow-payment-dreams-preventing.trycloudflare.com/voice/complete`

This is a free Cloudflare Quick Tunnel to the computer running ClearLine. HTTPS, the `/voice` webhook, and a simulated secure WebSocket call were verified on December 30, 2026. No live Twilio call has been placed. The tunnel has no uptime guarantee, changes address when restarted, and stops if the computer or process stops. Move to a stable free host before the judging period, February 4 to 16, 2027.

Vercel was not used: on December 30, 2026 it returned HTTP 402 and reported that the connected account was suspended and needed a valid payment method. The `server.js` and `vercel.json` files are prepared Vercel entry points only; they have not been deployed or verified on Vercel.

The hosted demo runs in rule-based mode with no paid language model. Use fictional details only. The demo's `/staff` page is publicly readable unless `STAFF_KEY` is configured. Intake records are local to the running instance and can disappear when it stops.

### Restart the temporary tunnel

From a checkout of this repository:

```bash
npm ci
LLM_DISABLED=1 PORT=18427 npm start
# In a second terminal, with cloudflared installed:
cloudflared tunnel --no-autoupdate --protocol http2 --url http://localhost:18427
```

Copy the new `https://...trycloudflare.com` address, append `/voice`, and update the Twilio number's webhook.

## Stable free hosting: Render

This prepared configuration has not been deployed. No Render account connection was available during preparation.

1. Sign in to https://dashboard.render.com/ using an existing free account.
2. Choose **New → Web Service** and connect the public repository `https://github.com/midnghtsapphire/clearline-intake`, branch `main`.
3. Use runtime **Node**, build command `npm ci`, start command `npm start`, and health check path `/health`. Choose the **Free** instance. Alternatively create a Blueprint from `render.yaml`, which specifies `plan: free`.
4. Set `LLM_DISABLED=1`. Leave any model API keys and `STAFF_FORWARD_NUMBER` unset to avoid extra charges.
5. Deploy and confirm that the new address serves `/health` and returns XML from `/voice`.
6. Set the Twilio webhook to the new Render address followed by `/voice`. The server derives the WebSocket address from the request host.
7. Render Free sleeps after 15 minutes of inactivity and takes about a minute to wake. Open `/health` before recording a call. Its local files are temporary. Do not attach a payment method; Render may bill overages if a payment method is present.

## Promo code request

1. Open https://twilio.devpost.com/ and click **Join Hackathon** with Audrey Evans's Devpost account.
2. Create or use a Twilio account.
3. Open the **credit request form** linked in **Get Set Up** on https://twilio.devpost.com/resources. Send one request only. Codes are first come, first served.
4. Fill in the entrant's details on the form. If the account already has an upgraded Twilio plan, select that option and enter the Account SID directly on the form; Twilio applies the credit manually within three business days. Do not copy the Account SID, auth token, or promo code into this repository.
5. Paste this text into the project description field:

> I'm requesting one free $25 Twilio promo code for ClearLine, my Track 1: The Voice AI Agent entry in the Twilio Voice AI Hackathon. ClearLine uses Twilio ConversationRelay to give legal-aid callers an accessible phone intake line in English and Spanish, with interruption, repeat and slow-down controls, keypad input, and a safety check.

Source code, if the form asks: `https://github.com/midnghtsapphire/clearline-intake`

Processing takes about three business days. No codes are fulfilled from December 23, 2026 through January 4, 2027. Best time to submit: January 5, 2027, and no later than January 22, 2027 at 1:00 PM MT. Codes expire January 25, 2027, 6:00 PM MT. Any charges beyond the $25 remain the account holder's responsibility.

## Twilio account and credit

1. Sign in at https://console.twilio.com/. For a new account, use https://www.twilio.com/try-twilio and verify the email and phone. Trial accounts do not include ConversationRelay. A new trial expires after 30 days.
2. Wait for the credit before buying a number.
3. **Trial account:** upgrade the account and apply the promo code during the upgrade. If the upgrade flow asks for funding, choose the promo code option. Leave automatic recharge off.
4. **Billing page:** open **Billing → Billing → Overview**, choose **Add more funds** on the balance card (**Make payment** for an invoiced billing group), open **Redeem promo code**, enter the code, and submit.
5. Confirm the $25 credit appears. If Twilio requires a payment method or any additional payment, stop and get Audrey's approval before entering payment details or paying. Do not enable automatic recharge.

## Phone number

1. The hackathon FAQ says the first month of a US or Canadian local or toll-free number is free. Later months, calls, and ConversationRelay usage can use the credit or create charges. Confirm the price on the review screen, and get Audrey's approval before purchasing.
2. In the current Twilio Console, open **Communications → Phone numbers & senders → Phone Numbers → Buy a phone number**.
3. Complete **Basic information** and choose the United States, a local number, and Voice capability; continue to select a number.
4. Select one voice-capable local number. Review the monthly and renewal price, then **Purchase** only if approved.
5. In the legacy Console, the equivalent path is **Phone Numbers → Manage → Buy a number**.
6. Skip optional messaging registration; ClearLine only receives voice calls.

## Webhook

1. First verify the host:
   ```bash
   curl -i https://fellow-payment-dreams-preventing.trycloudflare.com/health
   curl -i -X POST https://fellow-payment-dreams-preventing.trycloudflare.com/voice
   ```
   The second response must contain `<ConversationRelay url="wss://.../ws" ...>`. If the host has changed, replace the hostname in these commands and below.
2. Open the new number in the Twilio Console and find its **Voice** configuration.
3. For incoming calls (**A call comes in** in the legacy Console), select **Webhook** and enter:
   ```text
   https://fellow-payment-dreams-preventing.trycloudflare.com/voice
   ```
   Set the method to **HTTP POST** and save. Leave call recording off unless the caller has consented.
4. Optional signature validation: set `TWILIO_AUTH_TOKEN` on the host, then set `VALIDATE_TWILIO_SIGNATURE=1` and restart. In the current server, validation applies to POST requests to `/voice`.
5. Call the number from a phone. Confirm the greeting, answer with fictional details, try Spanish and the keypad, and confirm the intake appears at `/staff`. If the call fails, check Twilio Console's error logs and the server logs.
6. Record the demo with the caller's consent. The final YouTube video must be public and under 3 minutes, and should show a live call in the first 10 to 15 seconds.
7. On Devpost, create a project from the earlier submission draft, add the live phone number, public repository, and YouTube link, choose **Track 1: The Voice AI Agent**, and submit by January 25, 2027, 6:00 PM MT.

## Update: replacement temporary address — December 30, 2026, 10:06 PM MT

The first temporary tunnel stopped with its hosting processes. ClearLine was restarted. **Use this address instead of the earlier tunnel address above:**

- Browser demo: https://companion-dryer-drop-eventually.trycloudflare.com/
- Twilio voice webhook: https://companion-dryer-drop-eventually.trycloudflare.com/voice (HTTP POST)
- ConversationRelay WebSocket: wss://companion-dryer-drop-eventually.trycloudflare.com/ws

The new HTTPS address, health endpoint, voice webhook, and a simulated secure WebSocket call were verified. This address is also temporary.

## Demo video draft — December 30, 2026

A 2-minute 8-second captioned simulated-call video is saved in [demo-video-2026-12-30](demo-video-2026-12-30/README.md). Replace the simulated segment with a real call before uploading to YouTube.

## Current stable host: Vercel — December 30, 2026

**Use this address instead of the earlier temporary tunnel addresses.**

- Live browser demo: https://clearline-intake.vercel.app/
- Twilio voice webhook: https://clearline-intake.vercel.app/voice (HTTP POST)
- ConversationRelay WebSocket: wss://clearline-intake.vercel.app/ws
- Staff intake queue: https://clearline-intake.vercel.app/staff

Vercel serves both the HTTP pages and the ConversationRelay and browser-demo WebSockets. Live checks passed for the voice webhook, English and Spanish simulated intake calls, the safety scenario, and the browser demo connection. The deployment uses rule-based intake. Its intake records are temporary demo data, and a Vercel invocation is limited to 300 seconds. A Twilio phone number is still needed for real calls.

See [vercel-hosting-2026-12-30.md](vercel-hosting-2026-12-30.md) for details.
