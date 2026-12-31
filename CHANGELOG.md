# Changelog

## 2026-12-28

- Created ClearLine, an accessible voice intake assistant on Twilio ConversationRelay: TwiML webhook, ConversationRelay WebSocket handler, intake state machine with safety check, spelling and phone read-back, keypad entry, repeat/slow down, English/Spanish switching, person handoff, and read-back confirmation.
- Added optional language-model helper (OpenAI, OpenRouter, or any OpenAI-compatible endpoint) with rule-based fallback.
- Added staff intake queue, browser demo, ConversationRelay call simulator with six scenarios, and 11 automated tests.
- Added README, MIT LICENSE, .env.example, and Library sources and hackathon notes.

- Included .env.example, which the .env.* ignore rule had left out.

- Added the Devpost submission draft and demo video script to Library/.
- Repository made public, with the MIT license detected on the repository page.

## 2026-12-30

- Recorded a temporary public HTTPS/WSS demo and added the Twilio credit request and phone setup instructions.
- Added free Render configuration and prepared Vercel hosting entry points; neither permanent host has been deployed.

### 2026-12-30 — demo video and restarted temporary host

- Added a captioned 2:08 simulated-call demo video with scripts for replacing the simulated call with a real recording.
- Recorded the replacement temporary host address.

### 2026-12-30 — Vercel production deployment

- Added the Vercel adapter for HTTP and WebSocket routes and deployed ClearLine to https://clearline-intake.vercel.app/, with the Twilio webhook at `/voice`.
- Updated the README, hosting instructions, and submission draft with the stable address. Preserved the earlier Vercel configuration in Library/.

## 2026-12-30

- Added a demo video with narration in Audrey Evans's voice (`Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice.mp4`) and synchronized captions. The original video is unchanged.

## 2026-12-30 — Shortened narration and smooth transitions

- Added Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v2.mp4, with shorter narration, synchronized captions, 0.6-second crossfades, and a held and faded ending. Earlier videos are unchanged.
