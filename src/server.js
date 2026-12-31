// ClearLine server: TwiML webhook + ConversationRelay WebSocket + staff view + browser demo.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { IntakeSession } from "./intake.js";
import { saveIntake, listIntakes } from "./store.js";
import { modelStatus } from "./llm.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8080);
const PUBLIC_HOST = process.env.PUBLIC_HOST || ""; // e.g. clearline.example.com (no scheme)
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || "";
const VALIDATE = process.env.VALIDATE_TWILIO_SIGNATURE === "1" && Boolean(AUTH_TOKEN);
const STAFF_KEY = process.env.STAFF_KEY || "";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));

function publicHost(req) {
  return PUBLIC_HOST || req.headers["x-forwarded-host"] || req.headers.host || `localhost:${PORT}`;
}

// Twilio request signature: HMAC-SHA1 of the full URL plus sorted POST params, keyed by the auth token.
export function twilioSignatureValid(url, params, signature) {
  if (!signature) return false;
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
  const expected = crypto.createHmac("sha1", AUTH_TOKEN).update(Buffer.from(data, "utf8")).digest("base64");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function readBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (c) => { body += c; if (body.length > 1e6) req.destroy(); });
    req.on("end", () => resolve(body));
  });
}

function voiceTwiml(req) {
  const host = publicHost(req);
  const greeting = new IntakeSession({ useModel: false }).greeting().say;
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect action="https://${esc(host)}/voice/complete" method="POST">
    <ConversationRelay url="wss://${esc(host)}/ws" welcomeGreeting="${esc(greeting)}" welcomeGreetingInterruptible="any" interruptible="any" dtmfDetection="true" language="en-US" transcriptionLanguage="en-US">
      <Language code="es-US" ttsLanguage="es-US" transcriptionLanguage="es-US" />
    </ConversationRelay>
  </Connect>
</Response>`;
}

// After ConversationRelay ends, Twilio posts HandoffData here.
function completeTwiml(params) {
  let handoff = {};
  try { handoff = JSON.parse(params.HandoffData || "{}"); } catch { handoff = {}; }
  const reason = handoff.reason || "";
  if (reason === "person-requested") {
    // Replace the number below with the office's own line before going live.
    const forward = process.env.STAFF_FORWARD_NUMBER;
    if (forward) return `<?xml version="1.0" encoding="UTF-8"?><Response><Say>Please hold while I connect you.</Say><Dial>${esc(forward)}</Dial></Response>`;
    return `<?xml version="1.0" encoding="UTF-8"?><Response><Say>A staff member will call you back. Goodbye.</Say><Hangup/></Response>`;
  }
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>`;
}

function staffPage(records) {
  const rows = records.map((r) => `<article class="card">
    <h2>${esc(r.reference)} <span class="status">${esc(r.status)}</span></h2>
    <dl>
      <dt>Name</dt><dd>${esc(r.name || "—")}</dd>
      <dt>Phone</dt><dd>${esc(r.phone || "—")}</dd>
      <dt>County</dt><dd>${esc(r.county || "—")}</dd>
      <dt>Type of help</dt><dd>${esc(r.matter || "—")}</dd>
      <dt>Deadline</dt><dd>${esc(r.deadline || "none stated")}</dd>
      <dt>Other party</dt><dd>${esc(r.otherParty || "—")}</dd>
      <dt>Accommodation</dt><dd>${esc(r.accommodation || "none")}${r.speechPace === "slow" ? " (asked for slower speech)" : ""}</dd>
      <dt>Language</dt><dd>${esc(r.language)}</dd>
      <dt>Summary</dt><dd>${esc(r.summary || r.story || "—")}</dd>
      <dt>Completed</dt><dd>${esc(r.completedAt || "")}</dd>
    </dl>
    <details><summary>Call transcript</summary><ol>${(r.transcript || []).map((t) => `<li><strong>${esc(t.speaker)}:</strong> ${esc(t.text)}</li>`).join("")}</ol></details>
  </article>`).join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ClearLine staff intake queue</title>
<style>
body{font-family:system-ui,sans-serif;background:#fff;color:#111;margin:0;padding:1.5rem;line-height:1.5}
h1{font-size:1.8rem}.card{border:2px solid #1f3a5f;border-radius:10px;padding:1rem 1.25rem;margin:1rem 0;background:#f7fbff}
.status{font-size:.9rem;background:#1f3a5f;color:#fff;padding:.1rem .5rem;border-radius:6px}
dl{display:grid;grid-template-columns:11rem 1fr;gap:.25rem .75rem}dt{font-weight:700}dd{margin:0}
summary{cursor:pointer;font-weight:700}
</style></head><body><main>
<h1>ClearLine staff intake queue</h1>
<p>${records.length} intake${records.length === 1 ? "" : "s"}. Newest first. Demo data only; do not enter real client information in the demo.</p>
${rows || "<p>No intakes yet.</p>"}
</main></body></html>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  try {
    if (req.method === "GET" && url.pathname === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, service: "clearline-intake", model: modelStatus() }));
    }
    if ((req.method === "POST" || req.method === "GET") && url.pathname === "/voice") {
      const body = req.method === "POST" ? await readBody(req) : "";
      const params = Object.fromEntries(new URLSearchParams(body));
      if (VALIDATE && req.method === "POST") {
        const full = `https://${publicHost(req)}${req.url}`;
        if (!twilioSignatureValid(full, params, req.headers["x-twilio-signature"])) { res.writeHead(403); return res.end("invalid signature"); }
      }
      res.writeHead(200, { "Content-Type": "text/xml" });
      return res.end(voiceTwiml(req));
    }
    if (req.method === "POST" && url.pathname === "/voice/complete") {
      const params = Object.fromEntries(new URLSearchParams(await readBody(req)));
      res.writeHead(200, { "Content-Type": "text/xml" });
      return res.end(completeTwiml(params));
    }
    if (req.method === "GET" && url.pathname === "/staff") {
      if (STAFF_KEY && url.searchParams.get("key") !== STAFF_KEY) { res.writeHead(401, { "Content-Type": "text/plain" }); return res.end("Staff key required."); }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" });
      return res.end(staffPage(listIntakes()));
    }
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/demo")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(fs.readFileSync(path.join(__dirname, "../public/demo.html")));
    }
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  } catch (e) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Server error");
  }
});

// ConversationRelay connects to /ws. The browser demo connects to /demo-ws.
const relay = new WebSocketServer({ noServer: true });
const demo = new WebSocketServer({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  const { pathname } = new URL(req.url, "http://localhost");
  if (pathname === "/ws") relay.handleUpgrade(req, socket, head, (ws) => relay.emit("connection", ws, req));
  else if (pathname === "/demo-ws") demo.handleUpgrade(req, socket, head, (ws) => demo.emit("connection", ws, req));
  else socket.destroy();
});

function sendText(ws, text, lang) {
  if (ws.readyState !== ws.OPEN) return;
  ws.send(JSON.stringify({ type: "text", token: text, last: true, lang }));
}

relay.on("connection", (ws) => {
  let session = null;
  let chain = Promise.resolve();
  const useModel = process.env.LLM_DISABLED !== "1";

  async function deliver(result) {
    if (!result) return;
    if (result.languageSwitch) {
      ws.send(JSON.stringify({ type: "language", ttsLanguage: result.languageSwitch, transcriptionLanguage: result.languageSwitch }));
    }
    if (result.say) sendText(ws, result.say, result.lang);
    if (result.end) {
      // Give the last sentence a moment to be queued before ending the session.
      setTimeout(() => {
        if (ws.readyState === ws.OPEN) ws.send(JSON.stringify({ type: "end", handoffData: JSON.stringify({ reason: result.handoff || "done", reference: session?.record?.reference }) }));
      }, 300);
    }
  }

  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    chain = chain.then(async () => {
      switch (msg.type) {
        case "setup":
          session = new IntakeSession({ callSid: msg.callSid, from: msg.from, useModel, onSave: saveIntake });
          session.greeting(); // spoken by welcomeGreeting in TwiML
          break;
        case "prompt":
          if (!session || msg.last === false) return;
          await deliver(await session.handleText(msg.voicePrompt));
          break;
        case "dtmf":
          if (!session) return;
          await deliver(await session.handleDtmf(String(msg.digit)));
          break;
        case "interrupt":
          // Twilio stops playback. The caller's words arrive next as a prompt.
          if (session) session.interrupted = true;
          break;
        case "error":
          console.error("ConversationRelay error:", msg.description);
          break;
        default:
          break;
      }
    }).catch((e) => console.error("handler error", e?.message));
  });
});

// Browser demo: same engine, text in and text out, so the flow can be tried
// and recorded without a phone number. Uses fictional details only.
demo.on("connection", (ws) => {
  const session = new IntakeSession({ callSid: "browser-demo", from: "", useModel: process.env.LLM_DISABLED !== "1", onSave: saveIntake });
  const g = session.greeting();
  ws.send(JSON.stringify({ speaker: "agent", text: g.say, lang: g.lang }));
  let chain = Promise.resolve();
  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    chain = chain.then(async () => {
      const result = msg.digit ? await session.handleDtmf(String(msg.digit)) : await session.handleText(msg.text);
      if (result?.say) ws.send(JSON.stringify({ speaker: "agent", text: result.say, lang: result.lang, end: result.end, reference: session.record.reference }));
    }).catch(() => {});
  });
});

server.listen(PORT, () => {
  console.log(`ClearLine listening on http://localhost:${PORT}  (model: ${modelStatus()})`);
});

// Added 2026-12-30 for hosted deployment; local npm start is unchanged.
export default server;
