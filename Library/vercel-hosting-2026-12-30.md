# ClearLine on Vercel — December 30, 2026, 10:25 PM MT

Use this stable production address instead of the earlier temporary Cloudflare tunnels.

- Browser demo: https://clearline-intake.vercel.app/
- Alternate production address: https://clearline-intake-oaudrey-projects.vercel.app/
- Twilio voice webhook: https://clearline-intake.vercel.app/voice (HTTP POST)
- ConversationRelay WebSocket: wss://clearline-intake.vercel.app/ws
- End-of-call callback: https://clearline-intake.vercel.app/voice/complete (HTTP POST, set automatically by the TwiML)
- Staff intake queue: https://clearline-intake.vercel.app/staff
- Health check: https://clearline-intake.vercel.app/health

## Verified

GET requests to `/`, `/demo`, `/health`, `/voice`, and `/staff` returned HTTP 200. POST requests to `/voice` and `/voice/complete` returned the expected TwiML, pointing to the Vercel production address. Simulated WebSocket calls for the English intake, Spanish intake, and safety scenarios completed on `/ws`. The English test intake appeared on `/staff`. The browser demo WebSocket at `/demo-ws` sent its greeting and responded to a message. All 11 automated tests passed.

## Limits

- The deployment runs in rule-based mode (`LLM_DISABLED=1`); no paid language model is called.
- Intakes are stored in temporary `/tmp` storage. Separate function instances may not share records, and records can disappear when an instance stops or a new version is deployed. The staff queue is public unless `STAFF_KEY` is set. Use fictional details only.
- The Vercel function limit is set to 300 seconds per invocation. The adapter also closes a WebSocket after five minutes without incoming data. Calls longer than the function limit, or persistent intake storage, would need a persistent Node host and durable storage.
- No real Twilio phone call has been placed. A Twilio number with ConversationRelay is still required.

## Connect Twilio

In the Twilio Console, open the voice-capable phone number and set its incoming-call webhook (**A call comes in**) to `https://clearline-intake.vercel.app/voice`, with method **HTTP POST**. Then place a test call using fictional details. The remaining steps are in [hosting-and-twilio-setup-2026-12-30.md](hosting-and-twilio-setup-2026-12-30.md).

## Deployment configuration

The existing Vercel team `oaudrey-projects` hosts the project `clearline-intake`, with Fluid compute enabled. Project environment variables are `LLM_DISABLED=1` and `INTAKE_DIR=/tmp/clearline-intake/intakes`.

`vercel.json` rewrites the public routes to `api/clearline.mjs`. That adapter forwards HTTP requests to the existing server in `src/server.js` on a loopback address and forwards WebSocket upgrades to the same server using Vercel's request context. This production deployment was uploaded directly to Vercel; later changes should be deployed to the same project to keep the production address.

The earlier root `server.js` entry timed out when used directly on Vercel. It remains in the repository. The earlier configuration is preserved in [vercel-initial-config-2026-12-30.json](vercel-initial-config-2026-12-30.json). Local startup with `npm start` is unchanged.

Nothing was purchased and no plan was changed.
