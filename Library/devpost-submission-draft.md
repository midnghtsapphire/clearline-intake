# Twilio Voice AI Hackathon: submission draft

Prepared December 28, 2026 (MT). Nothing has been registered or submitted on Devpost.

- Hackathon: https://twilio.devpost.com/
- Rules: https://twilio.devpost.com/rules
- Deadline (verified live Dec 28, 2026): January 25, 2027, 5:00 PM PT = **6:00 PM MT**
- Track: **Track 1: The Voice AI Agent**
- Repository: https://github.com/midnghtsapphire/clearline-intake (public, MIT license detected by GitHub)
- Entrant: Audrey Evans

## Project name

ClearLine: accessible voice intake

## Elevator pitch (Devpost tagline, under 200 characters)

A phone intake line for legal-aid and paralegal offices that anyone can talk to: no menus, barge-in, repeat and slow-down, keypad backup, English and Spanish, and a safety check.

## About the project (text description)

### Inspiration

People who most need legal help often can't use a web form or a phone tree: someone facing eviction, a benefits cutoff, or a family emergency, a caller using a relay service, an older caller, or someone who is more comfortable in Spanish. They end up on hold, lost in menus, or giving up. ClearLine replaces that with a conversation.

### What it does

ClearLine answers a normal phone call and runs a legal intake the way a careful intake worker would:

1. Says it is an automated assistant and not a lawyer, and that it cannot give legal advice.
2. Asks whether the caller is safe to talk. If not, it stops the intake and gives 911 and 988 information.
3. Collects full name and reads it back; the caller can spell a last name letter by letter.
4. Offers the caller-ID number as the callback number, or takes a spoken or keypad number, and reads it back digit by digit.
5. Asks county, type of help, what is going on, any deadline or court date, the other party, and any accommodation for the callback.
6. Reads the whole intake back. The caller confirms or corrects any field before anything is saved.
7. Gives a reference number and saves a structured intake, with a one-sentence summary, to a staff queue.

At any point the caller can interrupt, say "repeat" or "slow down" (or press 0 or *), say "español" to switch the call to Spanish, or say "person" (or press 9) to be flagged for a staff callback.

### Who it is for

Legal-aid organizations, paralegal practices, and small firms that take intake calls, and the callers who find forms and menus hard to use.

### How it uses Twilio

ClearLine uses **Twilio ConversationRelay**. A Twilio phone number sends the incoming call to the app's `/voice` webhook, which returns:

```xml
<Connect action="https://YOUR_HOST/voice/complete">
  <ConversationRelay url="wss://YOUR_HOST/ws" welcomeGreeting="..." interruptible="any" dtmfDetection="true">
    <Language code="es-US" ttsLanguage="es-US" transcriptionLanguage="es-US" />
  </ConversationRelay>
</Connect>
```

ConversationRelay handles speech recognition, text-to-speech, and turn-taking. Over the WebSocket, ClearLine receives `setup`, `prompt`, `dtmf`, `interrupt`, and `error` messages and replies with `text` tokens, `language` switches for Spanish, and `end` with handoff data. The `<Connect>` action callback then hangs up or forwards a caller who asked for a person.

### How it was built

Node.js, the `ws` WebSocket library, and Twilio ConversationRelay. The conversation is a deterministic, reviewable state machine, so safety rules and confirmations always behave the same way. An optional language model (OpenAI, OpenRouter, or any OpenAI-compatible or local endpoint) writes a short summary of the caller's situation for staff and answers general questions about how intake works, without giving legal advice. If no model is reachable, the call continues in rule-based mode.

### Challenges

- Keeping the call natural while still confirming details that must be right, like names and phone numbers.
- Making keypad input work alongside voice, including the digit 0, which otherwise means "repeat".
- Switching languages mid-call without losing the caller's place.
- Handling a caller who is not safe without continuing to collect personal details.

### Accomplishments

- A complete intake call, from greeting to saved reference number, runs end to end over the ConversationRelay WebSocket protocol.
- 11 automated tests pass, and six simulated call scenarios pass: full intake, Spanish, interruption with repeat and slow down, keypad phone entry, safety escalation, and request for a person.
- A browser demo runs the same conversation engine, so the flow can be tried without a phone.

### What we learned

Accessibility features are conversation features: letting people interrupt, repeat, slow down, spell, and use the keypad makes the agent easier for everyone.

### What's next

- Live phone testing on a Twilio number with ConversationRelay.
- Staff notifications when a new intake arrives.
- More languages and a relay-service friendly mode.

### Built with

Twilio ConversationRelay, Twilio Programmable Voice, Node.js, WebSocket, OpenAI (optional)

## Try it out links

- Code: https://github.com/midnghtsapphire/clearline-intake
- Phone number for judges: **NOT YET AVAILABLE.** Needs a Twilio number with ConversationRelay enabled.
- Demo video: **NOT YET RECORDED.** Must be public on YouTube and under 3 minutes.

## Testing instructions for judges

Call [TWILIO NUMBER]. Say yes when asked if you are safe to talk, then give a made-up name and details. Try interrupting, saying "repeat", "slow down", "español", or "person", or pressing 0, *, 2, or 9. Please use fictional details only.

## Architecture write-up (optional field)

The caller reaches a Twilio phone number over the regular phone network. Twilio requests TwiML from ClearLine's `/voice` endpoint, which connects the call to ConversationRelay and opens a secure WebSocket to ClearLine's `/ws` endpoint. ConversationRelay turns the caller's speech into `prompt` messages and keypad presses into `dtmf` messages, and speaks the `text` messages ClearLine sends back. ClearLine's intake state machine tracks the step, applies safety and accessibility commands, and confirms details with read-back. When the caller describes their situation, an optional language model extracts a short neutral summary for staff. Completed intakes are saved and shown in the staff queue at `/staff`. When the conversation ends, ClearLine sends `end` with handoff data, and Twilio calls `/voice/complete`.

## Demo video script (target 2:30, under 3:00)

Show a live call working within the first 10 to 15 seconds. Use fictional details only. No copyrighted music.

| Time | Picture | Voiceover / call audio |
| --- | --- | --- |
| 0:00–0:15 | Phone dialing the ClearLine number; call connects; greeting plays. | Call audio: "Thanks for calling ClearLine, the intake line..." Voiceover: "This is ClearLine, a phone intake line for legal aid that anyone can just talk to." |
| 0:15–0:35 | Caller answers questions: name, spelling correction "L O P E Z", callback number read back. | Voiceover: "It confirms names by spelling and reads phone numbers back digit by digit." |
| 0:35–0:50 | Caller interrupts mid-sentence, then says "repeat" and "slow down". | Voiceover: "Callers can interrupt any time, ask it to repeat, or ask it to slow down." |
| 0:50–1:10 | Caller describes an eviction notice and a court date; continues through deadline, other party, accommodation. | Voiceover: "It asks about county, the kind of help, deadlines, and accommodations, in plain language." |
| 1:10–1:25 | Read-back of the full intake; caller says yes; reference number spoken. | Call audio of the read-back and reference number. |
| 1:25–1:40 | Staff queue page showing the saved intake and model summary. | Voiceover: "Staff see a structured intake with a short summary, ready for a callback." |
| 1:40–2:00 | Second call: caller says "español"; conversation continues in Spanish. | Voiceover: "Saying español switches the call to Spanish, right where the caller left off." |
| 2:00–2:15 | Keypad: caller enters a phone number with keys; presses 0 to repeat a question. | Voiceover: "The keypad works too, for callers who prefer it." |
| 2:15–2:30 | Simple architecture diagram: phone, Twilio ConversationRelay, ClearLine, language model, staff queue. | Voiceover: "Twilio ConversationRelay handles speech, voice, and turn-taking. ClearLine handles the intake, with an optional language model for summaries. ClearLine: a phone line people can actually talk to." |

If the live phone line is not ready, the browser demo at the app's home page runs the same conversation engine and can stand in for parts of the recording, but the rules ask for footage of the project functioning, and judges are given a phone number, so a real call is strongly preferred.

## Before submitting

1. Register for the hackathon on Devpost ("Join Hackathon") with Audrey's Devpost account.
2. Twilio: create or use a Twilio account. ConversationRelay is not available on trial accounts. Registered participants can request one free $25 promo code by January 22, 2027, 12:00 PM PT (1:00 PM MT). Promo codes are not fulfilled December 23 through January 4, and processing takes about three business days. Redeeming it means upgrading the trial account, which may ask for a payment method. Any spend needs Audrey's yes.
3. Host the server on a public HTTPS/WSS address and point the Twilio number's voice webhook to `/voice`.
4. Place a real test call and record the demo video; upload it publicly to YouTube.
5. Fill in the Devpost fields above, including the phone number, and submit before January 25, 2027, 6:00 PM MT.

## Update to Try it out links: Vercel — December 30, 2026

**Use this address instead of the earlier temporary tunnel addresses.**

- Live browser demo: https://clearline-intake.vercel.app/
- Twilio voice webhook: https://clearline-intake.vercel.app/voice (HTTP POST)
- ConversationRelay WebSocket: wss://clearline-intake.vercel.app/ws
- Staff intake queue: https://clearline-intake.vercel.app/staff

Vercel serves both the HTTP pages and the ConversationRelay and browser-demo WebSockets. Live checks passed for the voice webhook, English and Spanish simulated intake calls, the safety scenario, and the browser demo connection. The deployment uses rule-based intake. Its intake records are temporary demo data, and a Vercel invocation is limited to 300 seconds. A Twilio phone number is still needed for real calls.

Deployment details: [vercel-hosting-2026-12-30.md](vercel-hosting-2026-12-30.md). This is still a draft; nothing has been submitted on Devpost.
