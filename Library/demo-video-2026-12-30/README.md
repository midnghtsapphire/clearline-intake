# ClearLine demo video draft

December 30, 2026 (MT).

`twilio-clearline-demo-draft.mp4` is a captioned draft made from simulated calls to ClearLine over the ConversationRelay WebSocket protocol. All caller details are fictional. Speech is locally generated synthetic speech from eSpeak NG; there is no music. The draft is labeled as a simulation throughout the call and has not been published.

- `transcripts.json`: captured simulated-call messages.
- `saved-intake.json`: fictional intake saved by the first simulated call.
- `call.mp4` and `call.srt`: replaceable simulated-call segment and captions.
- `outro.mp4` and `outro.srt`: architecture closing segment.
- `render_draft.py`: regenerates the draft. Requires Python, Pillow, ffmpeg, and eSpeak NG.
- `assemble.py`: combines segments.

## Replace the simulation with a real call

Record a real call after Twilio is connected, with the consent of everyone recorded, using fictional details. Trim the recording so it and the closing segment together stay under 3 minutes. Show the call working within the first 10 to 15 seconds. Create an SRT caption file starting at the beginning of that recording.

Run from any directory:

```bash
python3 assemble.py \
  --real-call /path/to/real-call.mp4 \
  --captions /path/to/real-call.srt
```

This writes `twilio-clearline-demo-real.mp4` and a matching SRT, preserving the draft. Watch the result before uploading it publicly to YouTube.

Run render_draft.py first to create the intermediate call and outro segments needed by the replacement command. Generated files inside this folder are ignored by .gitignore.
