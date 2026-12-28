// Intake storage. Records are written as JSON files outside version control
// (data/ is git-ignored) because they contain caller details.
import fs from "node:fs";
import path from "node:path";

const DIR = process.env.INTAKE_DIR || path.resolve("data/intakes");

export function saveIntake(record) {
  fs.mkdirSync(DIR, { recursive: true });
  const safe = String(record.reference || "intake").replace(/[^A-Za-z0-9-]/g, "");
  const file = path.join(DIR, `${safe}-${Date.now()}.json`);
  fs.writeFileSync(file, JSON.stringify(record, null, 2));
  return file;
}

export function listIntakes() {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")); } catch { return null; } })
    .filter(Boolean)
    .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)));
}
