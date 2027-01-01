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

## 2026-12-30: Vercel production deployment

- Vercel became available again. Deployed ClearLine to production in the existing `oaudrey-projects` team: https://clearline-intake.vercel.app/ . Webhook: https://clearline-intake.vercel.app/voice (HTTP POST).
- Earlier root-server deployments built but timed out on dynamic requests. The working deployment uses `api/clearline.mjs` and rewrites in `vercel.json`. The previous `vercel.json` content is preserved in `Library/vercel-initial-config-2026-12-30.json`.
- Verified at about 10:25 PM MT: browser demo, health check, GET and POST `/voice`, POST `/voice/complete`, staff queue, `/ws`, and `/demo-ws`. Simulated English and Spanish calls saved intakes, and the safety scenario stopped the intake. All 11 automated tests passed.
- Added deployment details to Library/vercel-hosting-2026-12-30.md and updated README.md, the hosting guide, and Library/devpost-submission-draft.md.
- The deployment runs in rule-based mode (`LLM_DISABLED=1`); no paid language model is called.
- Intakes are stored in temporary `/tmp` storage. Separate function instances may not share records, and records can disappear when an instance stops or a new version is deployed. The staff queue is public unless `STAFF_KEY` is set. Use fictional details only.
- The Vercel function limit is set to 300 seconds per invocation. The adapter also closes a WebSocket after five minutes without incoming data. Calls longer than the function limit, or persistent intake storage, would need a persistent Node host and durable storage.
- No real Twilio phone call has been placed. A Twilio number with ConversationRelay is still required.
- Nothing was purchased. No Twilio number or Devpost submission was changed or created.
- This stable deployment replaces the temporary tunnels as the recommended host. If local fallback hosting is no longer needed, stop using those temporary addresses.

### Superseded (2026-12-30, Vercel deployment)

- Earlier statements that ClearLine had no stable host, that Vercel was unavailable because of HTTP 402, and that the temporary tunnel was the current address are superseded by this entry.

## 2026-12-30 - Add demo video narrated by Audrey Evans

- Time: 2026-12-30 22:39 MT.
- What: Added `Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice.mp4` and `Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice.srt`.
- Why: Audrey Evans requested narration using her own voice on HeyGen.
- How: Generated narration from the existing demo narration with Audrey Evans's HeyGen voice clone and combined it with the video using FFmpeg. Replaced only the staff update and closing narration, preserving the original video and burned-in captions. The simulated caller and ClearLine agent voices are unchanged. The original `Library/demo-video-2026-12-30/twilio-clearline-demo-draft.mp4` remains unchanged.
- Verified: 128.43 seconds, under the contest limit of 3 minutes. Full video decoded successfully; checked audio and video streams and compared frames. No additional purchase or Git LFS was used.
- Files: Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice.mp4, Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice.srt, CHANGELOG.md, LEDGER.md.

## 2026-12-30 23:16 MT - Shortened narration and smooth transitions

- What: Added Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v2.mp4, Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v2.srt, Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v2.script.md.
- Why: Audrey Evans reported that words were cut off and transitions were abrupt, and requested shorter, simpler narration.
- How: Shortened each narration section and generated a separate HeyGen clip for each section in Audrey Evans's voice. Checked each clip with speech recognition before editing. Included every complete clip, added silence after each section, and used 0.6-second video and audio crossfades only during silence. Held the final card for 3 seconds after the last word and faded out the audio and video. The simulated caller and ClearLine agent voices are unchanged.
- Verified: Duration 130.75 seconds. Full decode succeeded. Checked frames and audio at every transition and during the final 10 seconds.
- Files: Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v2.mp4, Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v2.srt, Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v2.script.md, CHANGELOG.md, LEDGER.md.

## 2026-12-31 09:02 MT - Demo video v3 with presenter

- What: Added Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v3.mp4 (131.60 seconds, 1920x1080).
- Why: Audrey Evans asked for the contest videos to have more bang and to put her on camera, using her HeyGen avatar.
- How: Used one HeyGen avatar video of her digital twin, driven only by her own two narration lines so the avatar does not lip-sync the caller or the ClearLine agent. Placed her full-frame beside a large title for the intro and the ending, and in a rounded picture-in-picture frame during the call. Scaled the demo picture to the left so the picture-in-picture frame sits in a side margin. Added a music bed with impact hits at the section changes, and kept the previous call audio, narration and timing. Extended the ending so it holds for 3 seconds after the last word before the fade.
- Verified: Full decode succeeded. The audio waveform matches the previous version (correlation about 0.97 overall and about 0.98 on the closing lines). Speech recognition of the closing lines recovered "Twilio handles the call. ClearLine handles the intake." The last word ends near 127.4 seconds, the picture stays up until the fade near 130.8 seconds, and the hold is about 3 seconds. Checked intro, call and ending frames.
- Files: Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v3.mp4, CHANGELOG.md, LEDGER.md.

## 2026-12-31 17:38 MT - Twilio ClearLine demo video v4

- What: Added Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v4.mp4 (131.60 seconds, 1920x1080).
- Why: Audrey Evans chose her original HeyGen look "Audrey with pastel hair podcasting" as the presenter.
- How: Generated one HeyGen video of that original photo look, driven by the same presenter audio used for v3, in her voice clone. Rebuilt the v3 layout with that presenter and kept the v3 audio track unchanged.
- Verified: Full decode succeeded. The audio stream is identical to the v3 audio stream. Speech recognition of the closing lines matched v3, ending near 127.6 seconds. The closing card "Thanks for watching" stays visible until about 130.8 seconds, then fades.
- Files: Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v4.mp4, CHANGELOG.md, LEDGER.md.

## 2026-12-31 20:55 MT - Twilio ClearLine demo v5

- What: Added Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v5.mp4 (118.48 seconds, 1920x1080).
- Why: Audrey Evans approved the HeyGen look "Audrey podcasting - slim, healthy teeth" for the contest videos.
- How: Generated one HeyGen video of that look on Avatar 6 Pro, driven by the same avatar audio as the previous version. Rebuilt the v4 layout with that presenter and kept the v4 call audio, then shortened each section join, with 40 ms audio crossfades and short dissolves. Captions and visuals were cut on the same timeline.
- Verified: Full decode succeeded. Speech recognition recovered the call and the closing lines "Twilio handles the call" and "ClearLine handles the intake." The ending card, including "Thanks for watching", stays visible for more than 3 seconds before the fade.
- Files: Library/demo-video-2026-12-30/twilio-clearline-demo-draft-audrey-voice-v5.mp4, CHANGELOG.md, LEDGER.md.
