# ClearLine: accessible voice intake

ClearLine is a phone intake assistant for legal-aid offices and paralegal practices. A caller dials a normal phone number and talks naturally. ClearLine checks that the caller is safe to talk, collects their name, callback number, county, type of legal problem, deadline, the other party, and any accommodation they need, reads everything back, and saves a structured intake for staff to review and call back.

It is built for callers who struggle with web forms and phone menus: people using screen readers or relay services, people with limited English, older callers, and people in stressful situations such as an eviction or a benefits cutoff.

Built on **Twilio ConversationRelay**, which handles speech recognition, text-to-speech, and turn-taking on a live call. ClearLine runs the conversation and connects an optional language model.

## Why it is different from a phone menu

- **No menus.** Callers speak in their own words; there are no "press 1" trees required.
- **Barge-in.** Callers can interrupt the assistant at any time (`interruptible="any"`).
- **Repeat and slow down.** Say "repeat" or "slow down", or press 0 or * on the keypad.
- **Spelling confirmation.** Names are read back, and callers can spell a last name letter by letter.
- **Phone numbers read back digit by digit**, spoken or entered on the keypad.
- **English and Spanish** in the same call. Say "español" and the call switches language mid-stream.
- **Safety first.** If a caller says they are not safe, ClearLine stops the intake and gives 911 and 988 information.
- **A person on request.** Say "person" or press 9; the intake is flagged for a staff callback (or forwarded to the office line if one is configured).
- **Read-back before saving.** Nothing is submitted until the caller confirms, and they can correct any field.
- **Not legal advice.** The assistant says so up front and never advises; staff follow up.
- **Works without a model.** The conversation is a reviewable state machine. A language model, when configured, adds a one-sentence summary for staff and answers general questions about the intake process. If the model is unavailable, the call continues.

## Architecture

```mermaid
flowchart LR
  Caller((Caller on any phone)) -- PSTN --> Twilio[Twilio phone number]
  Twilio -- "POST /voice" --> App[ClearLine server]
  App -- "TwiML: Connect + ConversationRelay" --> Twilio
  Twilio <-- "WebSocket /ws: setup, prompt, dtmf, interrupt" --> App
  Twilio -- "speech-to-text / text-to-speech" --> Caller
  App --> Engine[Intake state machine<br/>safety, slots, read-back, keypad, English/Spanish]
  Engine -. optional .-> LLM[Language model<br/>OpenAI, OpenRouter, or local OpenAI-compatible]
  Engine --> Store[(Intake records)]
  Store --> Staff[Staff queue /staff]
  Browser[Browser demo /] <-- "/demo-ws" --> Engine
```

## Run it locally (no Twilio account needed)

Requires Node.js 20 or newer.

```bash
npm install
npm test
PORT=8080 npm start
```

Then:

- Open http://localhost:8080/ for the browser demo. Type replies, or use the microphone where the browser supports speech recognition. Use made-up details only.
- Open http://localhost:8080/staff for the staff intake queue.
- Simulate a Twilio ConversationRelay call over the same WebSocket protocol Twilio uses:

```bash
npm run simulate -- ws://localhost:8080/ws happy
npm run simulate -- ws://localhost:8080/ws spanish
npm run simulate -- ws://localhost:8080/ws keypad
npm run simulate -- ws://localhost:8080/ws interrupt
npm run simulate -- ws://localhost:8080/ws safety
npm run simulate -- ws://localhost:8080/ws person
```

Optional model: set `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, or `LLM_BASE_URL` + `LLM_API_KEY` (see `.env.example`). Set `LLM_DISABLED=1` for rule-based mode.

## Connect a real phone number

1. Create a Twilio account and get a voice-capable phone number. Note: Twilio trial accounts do not include ConversationRelay. The Twilio Voice AI Hackathon offers registered participants a free $25 promo code, requested by January 22, 2027 at 12:00 PM PT, which is applied when the trial account is upgraded.
2. Expose this server on a public HTTPS/WSS host (for example a tunnel or any Node host) and set `PUBLIC_HOST` to that hostname.
3. In the Twilio Console, set the phone number's **A call comes in** webhook to `https://YOUR_HOST/voice` (HTTP POST).
4. Optional: set `TWILIO_AUTH_TOKEN` and `VALIDATE_TWILIO_SIGNATURE=1` to reject webhook requests that are not signed by Twilio.
5. Call the number.

## Endpoints

| Path | Purpose |
| --- | --- |
| `POST /voice` | Returns TwiML that connects the call to ConversationRelay with the welcome greeting, barge-in, DTMF detection, and Spanish language mapping. |
| `WSS /ws` | ConversationRelay WebSocket: handles `setup`, `prompt`, `dtmf`, `interrupt`, and `error`; sends `text`, `language`, and `end`. |
| `POST /voice/complete` | `<Connect>` action callback; reads handoff data and hangs up or forwards to staff. |
| `GET /staff` | Staff intake queue (optionally protected by `STAFF_KEY`). |
| `GET /` and `WSS /demo-ws` | Browser demo using the same conversation engine. |
| `GET /health` | Health check and model status. |

## Project layout

```
src/server.js          HTTP + WebSocket server, TwiML
src/intake.js          Conversation engine (state machine, accessibility commands, safety)
src/llm.js             Optional language-model helper with fallback
src/store.js           Saves intake records to data/ (git-ignored)
public/demo.html       Browser demo
scripts/simulate-call.js  ConversationRelay call simulator
test/intake.test.js    Automated tests
Library/               Sources and references
```

## Privacy

Intake records can contain personal details. They are stored only in `data/`, which is excluded from version control. Use fictional details for demos and testing.

## License

MIT. See [LICENSE](LICENSE).

## Hosting and hackathon setup — December 30, 2026

A temporary public demo is running at https://fellow-payment-dreams-preventing.trycloudflare.com/ with the Twilio webhook at `/voice`. See [Library/hosting-and-twilio-setup-2026-12-30.md](Library/hosting-and-twilio-setup-2026-12-30.md) for its limitations, free Render deployment steps, the promo code request, and Twilio phone setup.

Update, December 30, 2026: the earlier temporary tunnel stopped. The current temporary demo is https://companion-dryer-drop-eventually.trycloudflare.com/ ; its webhook is at the same address followed by /voice. See [the demo video draft](Library/demo-video-2026-12-30/README.md).

## Current stable host: Vercel — December 30, 2026

**Use this address instead of the earlier temporary tunnel addresses.**

- Live browser demo: https://clearline-intake.vercel.app/
- Twilio voice webhook: https://clearline-intake.vercel.app/voice (HTTP POST)
- ConversationRelay WebSocket: wss://clearline-intake.vercel.app/ws
- Staff intake queue: https://clearline-intake.vercel.app/staff

Vercel serves both the HTTP pages and the ConversationRelay and browser-demo WebSockets. Live checks passed for the voice webhook, English and Spanish simulated intake calls, the safety scenario, and the browser demo connection. The deployment uses rule-based intake. Its intake records are temporary demo data, and a Vercel invocation is limited to 300 seconds. A Twilio phone number is still needed for real calls.

See [Library/vercel-hosting-2026-12-30.md](Library/vercel-hosting-2026-12-30.md) for verification details and deployment configuration.
