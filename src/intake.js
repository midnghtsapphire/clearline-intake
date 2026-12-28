// ClearLine intake conversation engine.
// A deterministic, reviewable state machine runs the call. The optional
// language model (src/llm.js) only helps understand long answers and answer
// process questions; every safety rule below is enforced in code.

import { extractDetails, answerProcessQuestion } from "./llm.js";

export const MATTERS = ["housing", "family", "benefits", "debt", "employment", "immigration", "criminal record", "other"];

const T = {
  en: {
    greet: "Thanks for calling ClearLine, the intake line. I'm an automated assistant, not a lawyer, and I can't give legal advice. I'll take a few details so a staff member can call you back. You can interrupt me at any time, say \"repeat\", \"slow down\", or \"person\" to reach staff. Para español, diga \"español\". If this is an emergency, hang up and call 9 1 1. Are you safe to talk right now?",
    unsafe: "Your safety comes first. If you are in danger right now, please hang up and call 9 1 1. You can also call or text 9 8 8 for the Suicide and Crisis Lifeline. I won't ask you any more questions. When it's safe, you can call back any time. Take care.",
    askName: "Thank you. What is your full name?",
    spellName: (n) => `I heard ${n}. Is that right? You can say yes, or spell your last name for me.`,
    askSpell: "Please spell your last name, one letter at a time.",
    askPhone: (cid) => cid ? `Thanks. I see you're calling from ${sayDigits(cid)}. Is that the best number to call you back?` : "What is the best phone number to call you back?",
    askPhoneNew: "Okay. What number should we use?",
    confirmPhone: (p) => `I have ${sayDigits(p)}. Is that correct?`,
    phoneRetry: "Sorry, I didn't catch a full phone number. Please say the ten digits, or enter them on your keypad and press pound.",
    askCounty: "What county in Colorado do you live in?",
    askMatter: "What kind of help do you need? For example: housing, family, benefits, debt, work, immigration, or clearing a record.",
    askStory: "In your own words, tell me briefly what is going on. Take your time.",
    askDeadline: "Is there a deadline or court date coming up? If not, just say no.",
    askParty: "Who is on the other side? For example a landlord, an employer, a company, or another person. If you'd rather not say, say skip.",
    askAccess: "Do you need any accommodation for the call back, like a relay service, a specific language, or a certain time of day? If not, say no.",
    review: "Let me read that back.",
    reviewEnd: "Is all of that correct? Say yes to send it to staff, or tell me what to change.",
    changeWhat: "What should I change? You can say your name, phone number, county, type of help, deadline, other party, or accommodation.",
    done: (ref) => `Thank you. Your intake is saved. Your reference number is ${sayRef(ref)}. A staff member will review it and call you back. This is not legal advice. Goodbye.`,
    notSaved: "I wasn't able to confirm your details, so nothing was sent. A staff member can help if you call back. Goodbye.",
    repeatPrefix: "",
    slower: "Okay, I'll slow down.",
    person: "Of course. I'll mark your intake so a staff member calls you back, and I'll pass along what you've told me so far. Goodbye.",
    yesno: "Please say yes or no.",
    question: "Good question.",
    backToIntake: "Now, back to your intake.",
    fallback: "Sorry, I didn't catch that.",
  },
  es: {
    greet: "Gracias por llamar a ClearLine, la línea de admisión. Soy un asistente automatizado, no soy abogado y no puedo dar consejos legales. Tomaré algunos datos para que un miembro del personal le devuelva la llamada. Puede interrumpirme en cualquier momento, decir \"repita\", \"más despacio\", o \"persona\". Si es una emergencia, cuelgue y llame al 9 1 1. ¿Puede hablar con seguridad ahora?",
    unsafe: "Su seguridad es lo primero. Si está en peligro ahora, cuelgue y llame al 9 1 1. También puede llamar o enviar un mensaje de texto al 9 8 8. No le haré más preguntas. Cuando esté seguro, puede volver a llamar. Cuídese.",
    askName: "Gracias. ¿Cuál es su nombre completo?",
    spellName: (n) => `Escuché ${n}. ¿Es correcto? Puede decir sí, o deletrear su apellido.`,
    askSpell: "Por favor, deletree su apellido, letra por letra.",
    askPhone: (cid) => cid ? `Gracias. Veo que llama desde el ${sayDigits(cid)}. ¿Es el mejor número para devolverle la llamada?` : "¿Cuál es el mejor número de teléfono para devolverle la llamada?",
    askPhoneNew: "Bien. ¿Qué número debemos usar?",
    confirmPhone: (p) => `Tengo el ${sayDigits(p)}. ¿Es correcto?`,
    phoneRetry: "Lo siento, no escuché un número completo. Diga los diez dígitos, o márquelos en su teclado y presione numeral.",
    askCounty: "¿En qué condado de Colorado vive?",
    askMatter: "¿Qué tipo de ayuda necesita? Por ejemplo: vivienda, familia, beneficios, deudas, trabajo, inmigración o limpiar antecedentes.",
    askStory: "En sus propias palabras, cuénteme brevemente qué está pasando. Tómese su tiempo.",
    askDeadline: "¿Tiene una fecha límite o una cita en la corte pronto? Si no, diga no.",
    askParty: "¿Quién es la otra parte? Por ejemplo, un propietario, un empleador, una compañía u otra persona. Si prefiere no decirlo, diga omitir.",
    askAccess: "¿Necesita alguna adaptación para la llamada, como un servicio de relevo, un idioma específico o cierta hora del día? Si no, diga no.",
    review: "Permítame repetir los datos.",
    reviewEnd: "¿Está todo correcto? Diga sí para enviarlo al personal, o dígame qué cambiar.",
    changeWhat: "¿Qué debo cambiar? Puede decir su nombre, número de teléfono, condado, tipo de ayuda, fecha límite, otra parte o adaptación.",
    done: (ref) => `Gracias. Su solicitud está guardada. Su número de referencia es ${sayRef(ref)}. Un miembro del personal la revisará y le devolverá la llamada. Esto no es consejo legal. Adiós.`,
    notSaved: "No pude confirmar sus datos, así que no se envió nada. Un miembro del personal puede ayudarle si vuelve a llamar. Adiós.",
    repeatPrefix: "",
    slower: "Bien, hablaré más despacio.",
    person: "Por supuesto. Marcaré su solicitud para que un miembro del personal le llame, y le pasaré lo que me ha dicho hasta ahora. Adiós.",
    yesno: "Por favor diga sí o no.",
    question: "Buena pregunta.",
    backToIntake: "Ahora, volvamos a su solicitud.",
    fallback: "Lo siento, no entendí.",
  },
};

export function sayDigits(s) {
  return String(s).replace(/\D/g, "").split("").join(" ");
}
function sayRef(ref) {
  return String(ref).split("").map((c) => (c === "-" ? "," : c)).join(" ");
}

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ'\s]/g, " ").replace(/\s+/g, " ").trim();

function isYes(s) {
  const n = norm(s);
  return /^(yes|yeah|yep|yup|correct|right|thats right|that is right|sure|ok|okay|si|sip|claro|correcto|asi es|exacto)\b/.test(n) || /\b(yes|correct|si|correcto)\b/.test(n) && !isNo(s);
}
function isNo(s) {
  const n = norm(s);
  return /^(no|nope|nah|incorrect|wrong|not right|thats wrong|change)\b/.test(n);
}
function isSkip(s) {
  return /^(skip|none|no one|nobody|prefer not|rather not|omitir|nadie|ninguno|prefiero no)\b/.test(norm(s));
}

const EMERGENCY = /\b(kill myself|suicide|suicidal|end my life|hurt myself|going to hurt me|he is here|she is here|in danger|emergency|not safe|unsafe|scared for my life|matarme|suicidio|peligro|emergencia|no estoy segur)/;
const UNSAFE_SHORT = /^(no|nope|not really|not safe|no estoy|no segur)/;

const COMMANDS = {
  repeat: /\b(repeat|say that again|say again|what did you say|pardon|come again|repita|repetir|otra vez|como dijo)\b/,
  slower: /\b(slow down|slower|speak slowly|too fast|mas despacio|despacio|mas lento)\b/,
  person: /\b(person|human|representative|operator|staff member|real person|talk to someone|speak to someone|persona|operador|alguien real|hablar con alguien)\b/,
  spanish: /\b(espanol|spanish)\b/,
  english: /\b(english|ingles)\b/,
};

const DIGIT_WORDS = {
  zero: "0", oh: "0", o: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9",
  cero: "0", uno: "1", un: "1", dos: "2", tres: "3", cuatro: "4", cinco: "5", seis: "6", siete: "7", ocho: "8", nueve: "9",
};

export function digitsFromSpeech(text) {
  const words = norm(text).split(" ");
  let out = "";
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (/^\d+$/.test(w)) { out += w; continue; }
    if ((w === "double" || w === "doble") && i + 1 < words.length) {
      const nx = words[i + 1];
      const d = /^\d$/.test(nx) ? nx : DIGIT_WORDS[nx];
      if (d) { out += d + d; i++; continue; }
    }
    if (DIGIT_WORDS[w] !== undefined && !(w === "o" || w === "oh") ) { out += DIGIT_WORDS[w]; continue; }
    if ((w === "o" || w === "oh") && out.length) out += "0";
  }
  if (out.length === 11 && out.startsWith("1")) out = out.slice(1);
  return out;
}

export function formatPhone(d) {
  if (d.length !== 10) return d;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

const MATTER_WORDS = [
  ["housing", /\b(hous|evict|landlord|rent|apartment|lease|vivienda|desaloj|casero|renta|alquiler)/],
  ["family", /\b(family|divorce|custody|child support|protection order|restraining|familia|divorcio|custodia|manutencion|orden de proteccion)/],
  ["benefits", /\b(benefit|snap|food stamp|medicaid|disability|social security|unemployment|beneficio|estampilla|discapacidad|desempleo)/],
  ["debt", /\b(debt|collect|garnish|credit|loan|deuda|cobranza|embargo|credito|prestamo)/],
  ["employment", /\b(employ|job|fired|wage|boss|workplace|trabajo|empleo|despid|salario|jefe)/],
  ["immigration", /\b(immigra|visa|asylum|green card|inmigra|asilo|residencia)/],
  ["criminal record", /\b(record|expunge|seal|conviction|antecedent|borrar|sellar)/],
];

export function classifyMatter(text) {
  const n = norm(text);
  for (const [m, re] of MATTER_WORDS) if (re.test(n)) return m;
  return null;
}

const COUNTIES = ["adams","alamosa","arapahoe","archuleta","baca","bent","boulder","broomfield","chaffee","cheyenne","clear creek","conejos","costilla","crowley","custer","delta","denver","dolores","douglas","eagle","el paso","elbert","fremont","garfield","gilpin","grand","gunnison","hinsdale","huerfano","jackson","jefferson","kiowa","kit carson","la plata","lake","larimer","las animas","lincoln","logan","mesa","mineral","moffat","montezuma","montrose","morgan","otero","ouray","park","phillips","pitkin","prowers","pueblo","rio blanco","rio grande","routt","saguache","san juan","san miguel","sedgwick","summit","teller","washington","weld","yuma"];

export function findCounty(text) {
  const n = norm(text).replace(/\bcounty\b|\bcondado\b|\bde\b/g, " ").replace(/\s+/g, " ").trim();
  const sorted = [...COUNTIES].sort((a, b) => b.length - a.length);
  for (const c of sorted) if (new RegExp(`\\b${c}\\b`).test(n)) return c.replace(/\b\w/g, (x) => x.toUpperCase());
  return null;
}

function titleCase(s) {
  return String(s).trim().replace(/\s+/g, " ").split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}

function cleanName(text) {
  let n = String(text || "").trim().replace(/[.!?]+$/, "");
  n = n.replace(/^(my name is|i am|i'm|this is|it's|it is|me llamo|mi nombre es|soy)\s+/i, "");
  return titleCase(n).slice(0, 80);
}

function spellLetters(text) {
  const letters = norm(text).split(" ").filter((w) => /^[a-z]$/.test(w));
  if (letters.length >= 2) return letters.join("").toUpperCase();
  const compact = norm(text).replace(/\s/g, "");
  if (/^[a-z]{2,20}$/.test(compact) && /\s/.test(norm(text)) === false) return compact.toUpperCase();
  return null;
}

let counter = 0;
export function newReference(now = new Date()) {
  counter = (counter + 1) % 1000;
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const r = Math.floor(Math.random() * 90 + 10);
  return `CL-${mm}${dd}-${r}${String(counter).padStart(2, "0")}`.slice(0, 13);
}

export class IntakeSession {
  constructor({ callSid = "local", from = "", useModel = true, onSave = null, now = () => new Date() } = {}) {
    this.callSid = callSid;
    this.from = from;
    this.callerId = /^\+1\d{10}$/.test(from) ? from.slice(2) : "";
    this.useModel = useModel;
    this.onSave = onSave;
    this.now = now;
    this.lang = "en";
    this.step = "safety";
    this.record = { reference: newReference(now()), callSid, language: "en", callerIdAvailable: Boolean(this.callerId) };
    this.lastPrompt = "";
    this.transcript = [];
    this.slow = false;
    this.ended = false;
    this.dtmfBuffer = "";
    this.returnStep = null;
    this.modelUsed = new Set();
    this.startedAt = now().toISOString();
  }

  t(key, ...args) {
    const v = T[this.lang][key];
    return typeof v === "function" ? v(...args) : v;
  }

  // Result shape: { say, lang, end, handoff, languageSwitch, slow }
  reply(say, extra = {}) {
    this.lastPrompt = say;
    return { say, lang: this.lang === "es" ? "es-US" : "en-US", end: false, ...extra };
  }

  greeting() {
    const g = this.t("greet");
    this.transcript.push({ speaker: "agent", text: g });
    return this.reply(g);
  }

  ask(step) {
    this.step = step;
    switch (step) {
      case "name": return this.reply(this.t("askName"));
      case "phone": return this.reply(this.t("askPhone", this.callerId ? formatPhone(this.callerId) : ""));
      case "county": return this.reply(this.t("askCounty"));
      case "matter": return this.reply(this.t("askMatter"));
      case "story": return this.reply(this.t("askStory"));
      case "deadline": return this.reply(this.t("askDeadline"));
      case "party": return this.reply(this.t("askParty"));
      case "access": return this.reply(this.t("askAccess"));
      case "review": return this.reply(this.reviewText());
      default: return this.reply(this.t("fallback"));
    }
  }

  reviewText() {
    const r = this.record;
    const es = this.lang === "es";
    const parts = es ? [
      `Nombre: ${r.name || "no indicado"}.`,
      `Teléfono: ${r.phone ? sayDigits(r.phone) : "no indicado"}.`,
      `Condado: ${r.county || "no indicado"}.`,
      `Tipo de ayuda: ${r.matter || "no indicado"}.`,
      `Fecha límite: ${r.deadline || "ninguna"}.`,
      `Otra parte: ${r.otherParty || "no indicada"}.`,
      `Adaptación: ${r.accommodation || "ninguna"}.`,
    ] : [
      `Name: ${r.name || "not given"}.`,
      `Phone: ${r.phone ? sayDigits(r.phone) : "not given"}.`,
      `County: ${r.county || "not given"}.`,
      `Type of help: ${r.matter || "not given"}.`,
      `Deadline: ${r.deadline || "none"}.`,
      `Other party: ${r.otherParty || "not given"}.`,
      `Accommodation: ${r.accommodation || "none"}.`,
    ];
    return `${this.t("review")} ${parts.join(" ")} ${this.t("reviewEnd")}`;
  }

  async finish(status) {
    this.ended = true;
    this.record.status = status;
    this.record.language = this.lang;
    this.record.speechPace = this.slow ? "slow" : "normal";
    this.record.startedAt = this.startedAt;
    this.record.completedAt = this.now().toISOString();
    this.record.modelsUsed = [...this.modelUsed];
    this.record.transcript = this.transcript;
    if (this.onSave) await this.onSave(this.record);
  }

  // Keypad input. During phone capture, digits accumulate until '#'.
  async handleDtmf(digit) {
    if (this.ended) return null;
    const enteringPhone = this.step === "phone_entry" || this.step === "phone_new";
    if (digit === "0" && !enteringPhone) return this.reply(this.lastPrompt);
    if (digit === "*") { this.slow = true; return this.reply(`${this.t("slower")} ${this.lastPrompt}`, { slow: true }); }
    if (digit === "9" && !(this.step === "phone_entry" || this.step === "phone_confirm" && false)) {
      // 9 reaches a person, except while entering a phone number.
    }
    if (enteringPhone) {
      if (digit === "#") {
        const d = this.dtmfBuffer;
        this.dtmfBuffer = "";
        return this.handleText(d);
      }
      if (/^\d$/.test(digit)) this.dtmfBuffer += digit;
      return null;
    }
    if (digit === "9") return this.requestPerson();
    if (digit === "1" && this.lang !== "en") return this.switchLang("en");
    if (digit === "2" && this.lang !== "es") return this.switchLang("es");
    return null;
  }

  switchLang(lang) {
    this.lang = lang;
    this.record.language = lang;
    const again = this.promptForStep();
    return this.reply(again, { languageSwitch: lang === "es" ? "es-US" : "en-US" });
  }

  promptForStep() {
    switch (this.step) {
      case "safety": return this.t("greet");
      case "name": return this.t("askName");
      case "name_confirm": return this.t("spellName", this.record.name);
      case "name_spell": return this.t("askSpell");
      case "phone": return this.t("askPhone", this.callerId ? formatPhone(this.callerId) : "");
      case "phone_entry": case "phone_new": return this.t("askPhoneNew");
      case "phone_confirm": return this.t("confirmPhone", formatPhone(this.record.phonePending || ""));
      case "county": return this.t("askCounty");
      case "matter": return this.t("askMatter");
      case "story": return this.t("askStory");
      case "deadline": return this.t("askDeadline");
      case "party": return this.t("askParty");
      case "access": return this.t("askAccess");
      case "review": return this.reviewText();
      case "change": return this.t("changeWhat");
      default: return this.lastPrompt;
    }
  }

  async requestPerson() {
    await this.finish("callback-requested-person");
    return this.reply(this.t("person"), { end: true, handoff: "person-requested" });
  }

  nextAfter(step) {
    const order = ["name", "phone", "county", "matter", "story", "deadline", "party", "access", "review"];
    if (this.returnStep === "review" && step !== "review") {
      this.returnStep = null;
      return "review";
    }
    const i = order.indexOf(step);
    return order[Math.min(i + 1, order.length - 1)];
  }

  async handleText(raw) {
    const text = String(raw || "").trim();
    if (this.ended || !text) return null;
    this.transcript.push({ speaker: "caller", text });
    const n = norm(text);
    const out = await this.route(text, n);
    if (out?.say) this.transcript.push({ speaker: "agent", text: out.say });
    return out;
  }

  async route(text, n) {
    // Global commands, available at every step.
    if (COMMANDS.spanish.test(n) && n.split(" ").length <= 4 && this.lang !== "es") return this.switchLang("es");
    if (COMMANDS.english.test(n) && n.split(" ").length <= 4 && this.lang !== "en" && this.step !== "safety") return this.switchLang("en");
    if (COMMANDS.repeat.test(n)) return this.reply(this.lastPrompt);
    if (COMMANDS.slower.test(n)) { this.slow = true; return this.reply(`${this.t("slower")} ${this.lastPrompt}`, { slow: true }); }
    if (COMMANDS.person.test(n)) return this.requestPerson();

    // Safety checks at any point.
    if (EMERGENCY.test(n) && !(this.step === "safety" && false)) {
      if (this.step !== "story" || /\b(kill myself|suicide|suicidal|in danger|not safe|peligro|matarme)\b/.test(n)) {
        await this.finish("safety-escalation");
        return this.reply(this.t("unsafe"), { end: true, handoff: "safety" });
      }
    }

    // A question about the process, not an answer.
    const looksLikeQuestion = /\?$/.test(text) || /^(what|how|who|when|why|can you|do you|is this|que|como|quien|cuando|puedo|puede)\b/.test(n);
    if (looksLikeQuestion && !["story"].includes(this.step) && !/\b(repeat|repita)\b/.test(n)) {
      let answer = null;
      if (this.useModel) {
        const a = await answerProcessQuestion(text, this.lang);
        if (a) { answer = a.text; this.modelUsed.add(a.model); }
      }
      if (!answer) {
        answer = this.lang === "es"
          ? "Puedo anotar su pregunta para el personal. La llamada es gratuita y un miembro del personal revisa cada solicitud."
          : "I can note your question for the staff. Calling is free, and a staff member reviews every intake.";
        this.record.questions = [...(this.record.questions || []), text];
      }
      return this.reply(`${answer} ${this.promptForStep()}`);
    }

    switch (this.step) {
      case "safety": {
        if (UNSAFE_SHORT.test(n) || /\b(no)\b/.test(n) && n.split(" ").length <= 3) {
          await this.finish("safety-escalation");
          return this.reply(this.t("unsafe"), { end: true, handoff: "safety" });
        }
        return this.ask("name");
      }
      case "name": {
        const name = cleanName(text);
        if (!name) return this.reply(`${this.t("fallback")} ${this.t("askName")}`);
        this.record.name = name;
        this.step = "name_confirm";
        return this.reply(this.t("spellName", name));
      }
      case "name_confirm": {
        if (isYes(text)) return this.ask(this.nextAfter("name"));
        const spelled = spellLetters(text.replace(/\b(no|it's|its|spelled|spell|is)\b/gi, " "));
        if (spelled) {
          const parts = this.record.name.split(" ");
          parts[parts.length - 1] = titleCase(spelled);
          this.record.name = parts.join(" ");
          this.record.nameSpelled = spelled;
          return this.ask(this.nextAfter("name"));
        }
        if (isNo(text)) { this.step = "name_spell"; return this.reply(this.t("askSpell")); }
        // Caller restated the name.
        this.record.name = cleanName(text);
        return this.reply(this.t("spellName", this.record.name));
      }
      case "name_spell": {
        const spelled = spellLetters(text);
        if (spelled) {
          const parts = (this.record.name || "").split(" ").filter(Boolean);
          if (parts.length > 1) parts[parts.length - 1] = titleCase(spelled); else parts.push(titleCase(spelled));
          this.record.name = parts.join(" ");
          this.record.nameSpelled = spelled;
        }
        return this.ask(this.nextAfter("name"));
      }
      case "phone": {
        if (this.callerId && isYes(text)) {
          this.record.phone = this.callerId;
          this.record.phoneSource = "caller-id";
          return this.ask(this.nextAfter("phone"));
        }
        const d = digitsFromSpeech(text);
        if (d.length === 10) {
          this.record.phonePending = d;
          this.step = "phone_confirm";
          return this.reply(this.t("confirmPhone", formatPhone(d)));
        }
        if (isNo(text) || !d) { this.step = "phone_new"; return this.reply(this.t("askPhoneNew")); }
        this.step = "phone_new";
        return this.reply(this.t("phoneRetry"));
      }
      case "phone_entry":
      case "phone_new": {
        const d = digitsFromSpeech(text);
        if (d.length === 10) {
          this.record.phonePending = d;
          this.step = "phone_confirm";
          return this.reply(this.t("confirmPhone", formatPhone(d)));
        }
        return this.reply(this.t("phoneRetry"));
      }
      case "phone_confirm": {
        if (isYes(text)) {
          this.record.phone = this.record.phonePending;
          this.record.phoneSource = "spoken-or-keypad";
          delete this.record.phonePending;
          return this.ask(this.nextAfter("phone"));
        }
        const d = digitsFromSpeech(text);
        if (d.length === 10) { this.record.phonePending = d; return this.reply(this.t("confirmPhone", formatPhone(d))); }
        this.step = "phone_new";
        return this.reply(this.t("askPhoneNew"));
      }
      case "county": {
        this.record.county = findCounty(text) || titleCase(text.replace(/\b(county|condado)\b/gi, "").trim()).slice(0, 40);
        return this.ask(this.nextAfter("county"));
      }
      case "matter": {
        this.record.matter = classifyMatter(text) || "other";
        if (this.record.matter === "other") this.record.matterDescription = text.slice(0, 300);
        return this.ask(this.nextAfter("matter"));
      }
      case "story": {
        this.record.story = text.slice(0, 2000);
        if (!this.record.matter || this.record.matter === "other") {
          const m = classifyMatter(text);
          if (m) this.record.matter = m;
        }
        if (this.useModel) {
          const ex = await extractDetails(text, this.lang);
          if (ex) {
            this.modelUsed.add(ex._model);
            if (ex.summary) this.record.summary = String(ex.summary).slice(0, 400);
            if (ex.other_party && !this.record.otherParty) this.record.otherPartySuggested = String(ex.other_party).slice(0, 120);
            if (ex.deadline && !this.record.deadline) this.record.deadlineSuggested = String(ex.deadline).slice(0, 120);
            if (ex.county && !this.record.county) this.record.county = String(ex.county).slice(0, 40);
            if (ex.matter_type && MATTERS.includes(ex.matter_type) && (!this.record.matter || this.record.matter === "other")) this.record.matter = ex.matter_type;
          }
        }
        return this.ask(this.nextAfter("story"));
      }
      case "deadline": {
        if (isNo(text) || isSkip(text)) this.record.deadline = "";
        else this.record.deadline = text.slice(0, 200);
        return this.ask(this.nextAfter("deadline"));
      }
      case "party": {
        if (isSkip(text) || isNo(text)) this.record.otherParty = "";
        else this.record.otherParty = text.replace(/^(it's|it is|my|the)\s+/i, "").slice(0, 160);
        return this.ask(this.nextAfter("party"));
      }
      case "access": {
        if (isNo(text) || isSkip(text)) this.record.accommodation = "";
        else this.record.accommodation = text.slice(0, 200);
        return this.ask("review");
      }
      case "review": {
        if (isYes(text)) {
          await this.finish("submitted");
          return this.reply(this.t("done", this.record.reference), { end: true, handoff: "intake-complete" });
        }
        this.step = "change";
        if (!isNo(text) && this.fieldFromText(n)) return this.route(text, n);
        return this.reply(this.t("changeWhat"));
      }
      case "change": {
        const f = this.fieldFromText(n);
        if (!f) return this.reply(this.t("changeWhat"));
        this.returnStep = "review";
        if (f === "phone") { this.step = "phone_new"; return this.reply(this.t("askPhoneNew")); }
        return this.ask(f);
      }
      default:
        return this.reply(this.lastPrompt);
    }
  }

  fieldFromText(n) {
    if (/\b(name|nombre)\b/.test(n)) return "name";
    if (/\b(phone|number|telefono|numero)\b/.test(n)) return "phone";
    if (/\b(county|condado)\b/.test(n)) return "county";
    if (/\b(type|kind|help|matter|tipo|ayuda)\b/.test(n)) return "matter";
    if (/\b(story|situation|what happened|situacion)\b/.test(n)) return "story";
    if (/\b(deadline|court|fecha|corte)\b/.test(n)) return "deadline";
    if (/\b(other party|party|landlord|parte)\b/.test(n)) return "party";
    if (/\b(accommodation|adaptation|adaptacion)\b/.test(n)) return "access";
    return null;
  }
}
