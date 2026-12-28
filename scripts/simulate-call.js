#!/usr/bin/env node
// Simulates a Twilio ConversationRelay call against a running ClearLine server.
// Usage: node scripts/simulate-call.js [ws://localhost:8080/ws] [scenario]
// Scenarios: happy (default), spanish, interrupt, keypad, safety, person
import { WebSocket } from "ws";

const url = process.argv[2] || "ws://localhost:8080/ws";
const scenario = process.argv[3] || "happy";

const scenarios = {
  happy: [
    { type: "prompt", voicePrompt: "Yes, I can talk.", last: true },
    { type: "prompt", voicePrompt: "My name is Maria Lopez", last: true },
    { type: "prompt", voicePrompt: "No, it's L O P E Z", last: true },
    { type: "prompt", voicePrompt: "seven one nine, five five five, zero one four two", last: true },
    { type: "prompt", voicePrompt: "Yes that's right", last: true },
    { type: "prompt", voicePrompt: "El Paso County", last: true },
    { type: "prompt", voicePrompt: "Housing", last: true },
    { type: "prompt", voicePrompt: "My landlord gave me an eviction notice and I have a court date next Friday.", last: true },
    { type: "prompt", voicePrompt: "Court is next Friday", last: true },
    { type: "prompt", voicePrompt: "My landlord, Pine Street Apartments", last: true },
    { type: "prompt", voicePrompt: "Please call me in the afternoon", last: true },
    { type: "prompt", voicePrompt: "Yes", last: true },
  ],
  spanish: [
    { type: "prompt", voicePrompt: "Español", last: true },
    { type: "prompt", voicePrompt: "Sí", last: true },
    { type: "prompt", voicePrompt: "Me llamo José Ramírez", last: true },
    { type: "prompt", voicePrompt: "Sí", last: true },
    { type: "prompt", voicePrompt: "Sí", last: true },
    { type: "prompt", voicePrompt: "Denver", last: true },
    { type: "prompt", voicePrompt: "Beneficios", last: true },
    { type: "prompt", voicePrompt: "Me cortaron los beneficios de comida.", last: true },
    { type: "prompt", voicePrompt: "No", last: true },
    { type: "prompt", voicePrompt: "Omitir", last: true },
    { type: "prompt", voicePrompt: "No", last: true },
    { type: "prompt", voicePrompt: "Sí", last: true },
  ],
  interrupt: [
    { type: "prompt", voicePrompt: "Yes", last: true },
    { type: "interrupt", utteranceUntilInterrupt: "What is your", durationUntilInterruptMs: 700 },
    { type: "prompt", voicePrompt: "Dana Whitfield", last: true },
    { type: "prompt", voicePrompt: "Repeat", last: true },
    { type: "prompt", voicePrompt: "Slow down", last: true },
    { type: "prompt", voicePrompt: "Yes", last: true },
  ],
  keypad: [
    { type: "prompt", voicePrompt: "Yes", last: true },
    { type: "prompt", voicePrompt: "Sam Ortiz", last: true },
    { type: "prompt", voicePrompt: "Yes", last: true },
    { type: "prompt", voicePrompt: "No, use a different number", last: true },
    ...[..."7195550188"].map((d) => ({ type: "dtmf", digit: d })),
    { type: "dtmf", digit: "#" },
    { type: "prompt", voicePrompt: "Yes", last: true },
    { type: "dtmf", digit: "0" },
  ],
  safety: [
    { type: "prompt", voicePrompt: "No, I'm not safe", last: true },
  ],
  person: [
    { type: "prompt", voicePrompt: "Yes", last: true },
    { type: "prompt", voicePrompt: "I'd like to talk to a person", last: true },
  ],
};

const script = scenarios[scenario];
if (!script) { console.error("Unknown scenario. Choose: " + Object.keys(scenarios).join(", ")); process.exit(1); }

const ws = new WebSocket(url);
let i = 0;
let waiting = false;
let ended = false;

function next() {
  if (i >= script.length) { setTimeout(() => { if (!ended) { console.log("(end of script)"); ws.close(); } }, 1500); return; }
  const m = script[i++];
  if (m.type === "prompt") console.log("CALLER: " + m.voicePrompt);
  else if (m.type === "dtmf") console.log("CALLER: [key " + m.digit + "]");
  else if (m.type === "interrupt") console.log("CALLER: [interrupts while agent is speaking]");
  waiting = m.type === "prompt" || (m.type === "dtmf" && m.digit === "#");
  ws.send(JSON.stringify(m));
  if (!waiting) setTimeout(next, 150);
}

ws.on("open", () => {
  ws.send(JSON.stringify({ type: "setup", sessionId: "VXsimulated", callSid: "CAsimulated-" + scenario, from: "+17195550199", to: "+17195550100", direction: "inbound", callType: "PSTN", customParameters: {} }));
  console.log("AGENT (welcome greeting): played by Twilio from TwiML welcomeGreeting");
  setTimeout(next, 300);
});

ws.on("message", (raw) => {
  const m = JSON.parse(raw.toString());
  if (m.type === "text") console.log("AGENT: " + m.token + (m.lang ? "  [" + m.lang + "]" : ""));
  else if (m.type === "language") console.log("AGENT -> Twilio: switch language to " + (m.ttsLanguage || m.transcriptionLanguage));
  else if (m.type === "end") { console.log("AGENT -> Twilio: end session " + (m.handoffData || "")); ended = true; setTimeout(() => ws.close(), 200); return; }
  else console.log("AGENT -> Twilio: " + raw.toString());
  if (waiting) { waiting = false; setTimeout(next, 200); }
});

ws.on("close", () => process.exit(0));
ws.on("error", (e) => { console.error("Could not connect to " + url + ": " + e.message); process.exit(1); });
