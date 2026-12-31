# Ledger

## 2026-12-28: Project start and hackathon requirements

- Source: https://twilio.devpost.com/ and https://twilio.devpost.com/rules, read live on 2026-12-28. Grade: primary.
- Deadline: January 25, 2027, 5:00 PM PT = 6:00 PM MT.
- Required Twilio product: ConversationRelay or Agent Connect (recommended), or Media Streams or Elastic SIP Trunking. ClearLine uses ConversationRelay.
- Submission needs a public repo with an open source license shown at the top of the repo page, a text description, a YouTube demo under 3 minutes, and a phone number judges can dial.
- ConversationRelay is not available on Twilio trial accounts. A $25 hackathon promo code can be requested by January 22, 2027, 12:00 PM PT; not fulfilled December 23 to January 4.

## 2026-12-28: Build and local verification

- Implemented ConversationRelay message handling per Twilio docs: receives setup, prompt (last=true), dtmf, interrupt, error; sends text (token, last, lang), language, end (handoffData).
- Automated tests: 11 of 11 pass in rule-based mode.
- Simulated ConversationRelay calls passed for scenarios: happy, spanish, interrupt, keypad, safety, person.
- Live model check: OpenAI gpt-4o-mini returned a correct intake summary in about 2.3 seconds; process question answered without legal advice.
- Fixed during testing: keypad digit 0 was treated as "repeat" while entering a phone number.
- Not yet tested on a live Twilio phone call: requires a Twilio account with ConversationRelay enabled and a public WSS host.

## Superseded — do not use

- None.

## 2026-12-28: Include .env.example

- .env.example lists configuration names only, no values. It is now tracked so others can configure the app.

## 2026-12-28: Submission draft and publication

- Submission draft saved as Library/devpost-submission-draft.md. Phone number and demo video are still pending.
- Repository visibility changed from private to public for the hackathon submission requirement.

## 2026-12-30: Temporary public demo and Twilio setup instructions

- Source: live checks of https://twilio.devpost.com/, its rules, resources, and FAQ on 2026-12-30. Grade: primary. Deadlines remain January 22, 2027, 1:00 PM MT for the credit request and January 25, 2027, 6:00 PM MT for submission.
- Vercel project creation returned HTTP 402: the connected account is suspended and requires a payment method. Nothing was paid.
- Started ClearLine in rule-based mode and exposed it through a free Cloudflare Quick Tunnel: https://fellow-payment-dreams-preventing.trycloudflare.com/ . Verified /health, POST /voice, and a simulated WSS call. The tunnel is temporary and must be replaced before judging.
- Added render.yaml for Render Free, and server.js plus vercel.json as untested Vercel preparation. src/server.js now exports the existing server; local startup behavior is unchanged.
- Automated tests: 11 of 11 passed in rule-based mode.
- No Twilio number was purchased, no credit request was submitted, and no Devpost submission was made.

### Superseded — do not use (2026-12-30)

- Earlier statement that no public WSS host existed is superseded only for the temporary tunnel above. A stable host and a live Twilio phone call are still pending.

## 2026-12-30: Demo video and replacement temporary host

- The first quick tunnel, fellow-payment-dreams-preventing.trycloudflare.com, stopped; do not use it.
- Current temporary host: https://companion-dryer-drop-eventually.trycloudflare.com/ . Verified /health, POST /voice, and simulated WSS safety call.
- Demo video: Library/demo-video-2026-12-30/twilio-clearline-demo-draft.mp4, 128.4 seconds, 1280x720, H.264 video, synthetic speech audio, burned-in and embedded captions. Uses fictional details. Replacement assembly was tested with a short recording. Not uploaded to YouTube.
