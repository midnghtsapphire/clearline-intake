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

## 2026-12-31 — Demo video v3 with presenter

- Added Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v3.mp4, a punchier cut of the ClearLine demo. Audrey Evans appears on camera through her own HeyGen digital twin avatar, full-frame for the intro and the ending and in a rounded picture-in-picture frame during the call. The demo picture is scaled slightly so the picture-in-picture frame does not cover the intake screens. It adds bold high-contrast titles and a music bed with impact hits at the section changes, and keeps the call audio and her narration from the previous version. The ending shows "Thanks for watching" and holds for 3 seconds after the last word before the fade. Earlier videos are unchanged.

## 2026-12-31 (Twilio ClearLine demo video v4)

- Added Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v4.mp4. It keeps the v3 call audio, narration, music and timing, and shows Audrey Evans on camera with her original HeyGen look "Audrey with pastel hair podcasting", full-frame for the intro and the ending and in a picture-in-picture frame during the call. The ending card "Thanks for watching" stays fully visible for about 3 seconds after the last spoken line, then fades. Earlier videos are unchanged.

## 2026-12-31 (Twilio ClearLine demo v5)

- Added Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v5.mp4. It shows Audrey Evans on camera with her HeyGen look "Audrey podcasting - slim, healthy teeth", full-frame for the intro and the ending and in a picture-in-picture frame during the demo. The call audio and narration stay as in the previous cut. Section joins are tightened to short gaps with 40 ms audio crossfades and short visual dissolves, and the captions and visuals follow the shorter timing. The ending card, including "Thanks for watching", stays fully visible for more than 3 seconds before the fade. Earlier videos are unchanged.
