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
