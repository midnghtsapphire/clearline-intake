// Defaults for the Vercel deployment. Use rule-based intake to avoid model charges.
process.env.LLM_DISABLED ??= "1";
process.env.INTAKE_DIR ||= "/tmp/clearline-intake/intakes";
