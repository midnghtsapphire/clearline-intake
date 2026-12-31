// Vercel entrypoint for the existing ClearLine HTTP and WebSocket server.
process.env.LLM_DISABLED ??= "1";
if (process.env.VERCEL) process.env.INTAKE_DIR ||= "/tmp/clearline-intake/intakes";
if (process.env.VERCEL) process.env.PORT ||= "0";
const { default: server } = await import("./src/server.js");
export default server;
