// Optional language-model helper. The intake flow itself is a deterministic,
// reviewable state machine; the model is only used to (1) pull structured
// details out of a long, rambling answer and (2) answer a caller's general
// question about how intake works. If no model is reachable, the call
// continues with rule-based handling, so a model outage never drops a caller.
//
// Providers, tried in order:
//   OPENAI_API_KEY      -> https://api.openai.com/v1 (model OPENAI_MODEL, default gpt-4o-mini)
//   OPENROUTER_API_KEY  -> https://openrouter.ai/api/v1 (model OPENROUTER_MODEL, default a free model)
//   LLM_BASE_URL + LLM_API_KEY (+ LLM_MODEL) -> any OpenAI-compatible endpoint, including a local one
// Set LLM_DISABLED=1 to force rule-based mode.

const TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS || 6000);

export function providers() {
  if (process.env.LLM_DISABLED === "1") return [];
  const list = [];
  if (process.env.LLM_BASE_URL && process.env.LLM_API_KEY) {
    list.push({ name: "custom", base: process.env.LLM_BASE_URL.replace(/\/$/, ""), key: process.env.LLM_API_KEY, model: process.env.LLM_MODEL || "local-model" });
  }
  if (process.env.OPENAI_API_KEY) {
    list.push({ name: "openai", base: "https://api.openai.com/v1", key: process.env.OPENAI_API_KEY, model: process.env.OPENAI_MODEL || "gpt-4o-mini" });
  }
  if (process.env.OPENROUTER_API_KEY) {
    list.push({ name: "openrouter", base: "https://openrouter.ai/api/v1", key: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL || "particle-ai/particle-1:free" });
  }
  return list;
}

export function modelStatus() {
  const p = providers();
  return p.length ? p.map((x) => `${x.name}:${x.model}`).join(", ") : "rule-based (no model configured)";
}

async function chat(messages, { json = false, maxTokens = 300 } = {}) {
  for (const p of providers()) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const body = { model: p.model, messages, max_tokens: maxTokens, temperature: 0.2 };
      if (json) body.response_format = { type: "json_object" };
      const res = await fetch(`${p.base}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      if (!res.ok) continue;
      const data = await res.json();
      const msg = data?.choices?.[0]?.message;
      const text = (msg?.content || "").trim();
      if (text) return { text, provider: p.name, model: data.model || p.model };
    } catch {
      // try the next provider
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

function parseJson(text) {
  if (!text) return null;
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
}

// Pull intake fields out of a free-form description of the caller's situation.
export async function extractDetails(utterance, lang = "en") {
  const sys = `You extract intake details for a legal-aid style phone intake. Return ONLY a JSON object with these keys, using null when the caller did not say:
{"matter_type": one of "housing","family","benefits","debt","employment","immigration","criminal record","other", or null,
 "county": Colorado county name or null,
 "other_party": name of the landlord, employer, agency, or other person involved, or null,
 "deadline": any date, court date, or deadline the caller mentions, as spoken, or null,
 "summary": one neutral sentence summarizing the situation in ${lang === "es" ? "Spanish" : "English"}, or null}
Do not invent facts. Do not give legal advice.`;
  const r = await chat([{ role: "system", content: sys }, { role: "user", content: utterance }], { json: true, maxTokens: 250 });
  const parsed = parseJson(r?.text);
  return parsed ? { ...parsed, _model: `${r.provider}:${r.model}` } : null;
}

// Answer a general question about the intake process. Never legal advice.
export async function answerProcessQuestion(question, lang = "en") {
  const sys = `You are the voice of ClearLine, a phone intake assistant for a paralegal or legal-aid office. Answer in ${lang === "es" ? "Spanish" : "English"} in at most two short spoken sentences, plain words, no lists, no markdown.
You may explain how intake works: it is free to call, the caller can ask to repeat, slow down, switch language, use the keypad, or ask for a person; a staff member reviews every intake and calls back.
You must NOT give legal advice, predict outcomes, or tell the caller what to file. If asked for legal advice, say a staff member will go over that when they call back.
If the question is not about the intake process, say you can note it for the staff member.`;
  const r = await chat([{ role: "system", content: sys }, { role: "user", content: question }], { maxTokens: 120 });
  if (!r) return null;
  const clean = r.text.replace(/[*#_`]/g, "").replace(/\s+/g, " ").trim();
  return clean ? { text: clean, model: `${r.provider}:${r.model}` } : null;
}
