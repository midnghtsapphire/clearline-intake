import test from "node:test";
import assert from "node:assert/strict";
import { IntakeSession, digitsFromSpeech, classifyMatter, findCounty } from "../src/intake.js";

process.env.LLM_DISABLED = "1";

async function run(lines, opts = {}) {
  const saved = [];
  const s = new IntakeSession({ useModel: false, from: opts.from ?? "+17195550199", onSave: (r) => saved.push(structuredClone(r)) });
  s.greeting();
  const replies = [];
  for (const l of lines) {
    const r = Array.isArray(l) ? await s.handleDtmf(l[1]) : await s.handleText(l);
    replies.push(r);
  }
  return { s, replies, saved };
}

test("digit parsing handles words, double, and leading country code", () => {
  assert.equal(digitsFromSpeech("seven one nine, five five five, zero one four two"), "7195550142");
  assert.equal(digitsFromSpeech("719 555 0142"), "7195550142");
  assert.equal(digitsFromSpeech("1 719 555 0142"), "7195550142");
  assert.equal(digitsFromSpeech("seven one nine five five five oh one double four"), "7195550144");
});

test("matter and county classification", () => {
  assert.equal(classifyMatter("my landlord is evicting me"), "housing");
  assert.equal(classifyMatter("they cut my food stamps"), "benefits");
  assert.equal(findCounty("I live in El Paso County"), "El Paso");
  assert.equal(findCounty("denver"), "Denver");
});

test("happy path saves a confirmed intake", async () => {
  const { saved, replies } = await run([
    "Yes, I can talk.",
    "My name is Maria Lopez",
    "No, it's L O P E Z",
    "seven one nine, five five five, zero one four two",
    "Yes that's right",
    "El Paso County",
    "Housing",
    "My landlord gave me an eviction notice and I have a court date next Friday.",
    "Court is next Friday",
    "Pine Street Apartments",
    "Please call me in the afternoon",
    "Yes",
  ]);
  assert.match(replies[2].say, /best number|What is the best phone/i, JSON.stringify(replies.map((r) => r?.say)));
  assert.equal(saved.length, 1);
  const r = saved[0];
  assert.equal(r.status, "submitted");
  assert.equal(r.name, "Maria Lopez");
  assert.equal(r.phone, "7195550142");
  assert.equal(r.county, "El Paso");
  assert.equal(r.matter, "housing");
  assert.equal(r.deadline, "Court is next Friday");
  assert.match(r.reference, /^CL-\d{4}-\d{4}$/);
  assert.equal(replies.at(-1).end, true);
  assert.match(replies.at(-1).say, /reference number/);
});

test("caller id can be accepted as the callback number", async () => {
  const { s } = await run(["yes", "Ann Lee", "yes", "yes"]);
  assert.equal(s.record.phone, "7195550199");
  assert.equal(s.record.phoneSource, "caller-id");
});

test("repeat and slow down keep the current question", async () => {
  const { replies } = await run(["yes", "repeat", "slow down"]);
  assert.match(replies[0].say, /full name/);
  assert.equal(replies[1].say, replies[0].say);
  assert.match(replies[2].say, /slow down/);
  assert.match(replies[2].say, /full name/);
});

test("Spanish switch changes language and asks the same step", async () => {
  const { replies, s } = await run(["español"]);
  assert.equal(s.lang, "es");
  assert.equal(replies[0].languageSwitch, "es-US");
  assert.match(replies[0].say, /seguridad/);
});

test("unsafe caller gets safety resources and the call ends without intake", async () => {
  const { replies, saved } = await run(["No, I'm not safe"]);
  assert.equal(replies[0].end, true);
  assert.match(replies[0].say, /9 1 1/);
  assert.equal(saved[0].status, "safety-escalation");
  assert.equal(saved[0].name, undefined);
});

test("request for a person ends with a callback handoff", async () => {
  const { replies, saved } = await run(["yes", "I want to talk to a person"]);
  assert.equal(replies[1].end, true);
  assert.equal(replies[1].handoff, "person-requested");
  assert.equal(saved[0].status, "callback-requested-person");
});

test("keypad entry of a phone number", async () => {
  const lines = ["yes", "Sam Ortiz", "yes", "No, use a different number", ...[..."7195550188"].map((d) => ["dtmf", d]), ["dtmf", "#"], "yes"];
  const { s } = await run(lines);
  assert.equal(s.record.phone, "7195550188");
  assert.equal(s.step, "county");
});

test("correction at review returns to review", async () => {
  const { s, replies } = await run([
    "yes", "Ann Lee", "yes", "yes", "Denver", "debt", "A collector keeps calling me.", "no", "skip", "no",
    "No", "the county", "Pueblo",
  ]);
  assert.equal(s.record.county, "Pueblo");
  assert.equal(s.step, "review");
  assert.match(replies.at(-1).say, /Pueblo/);
});

test("a process question is answered without legal advice and repeats the prompt", async () => {
  const { replies } = await run(["yes", "How much does this cost?"]);
  assert.match(replies[1].say, /full name/);
});
