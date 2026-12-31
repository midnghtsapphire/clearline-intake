// Vercel adapter for ClearLine HTTP requests and ConversationRelay WebSockets.
import "./../src/vercel-env.mjs";
import http from "node:http";

const { default: server } = await import("../src/server.js");

// Listen only on loopback and forward requests with their original public headers.
let listening;
function localPort() {
  if (!listening) {
    listening = new Promise((resolve, reject) => {
      const onError = (err) => reject(err);
      server.once("error", onError);
      if (server.listening) {
        server.removeListener("error", onError);
        resolve(server.address().port);
      } else {
        server.listen(0, "127.0.0.1", () => {
          server.removeListener("error", onError);
          resolve(server.address().port);
        });
      }
    });
  }
  return listening;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const context = globalThis[Symbol.for("@vercel/request-context")]?.get?.() ?? {};

    if ((request.headers.get("upgrade") || "").toLowerCase() === "websocket") {
      if (typeof context.upgradeWebSocket !== "function") {
        return new Response("WebSocket upgrades are unavailable.", { status: 501 });
      }
      const { req, socket, head } = context.upgradeWebSocket();
      const path = url.pathname === "/api/clearline" ? (req.url || url.pathname) : url.pathname;
      req.url = path;
      server.emit("upgrade", req, socket, head);
      // Bound idle connections to limit hosting usage.
      const idleMs = 5 * 60 * 1000;
      let timer;
      const reset = () => {
        clearTimeout(timer);
        timer = setTimeout(() => socket.destroy(), idleMs);
        timer.unref?.();
      };
      reset();
      socket.on("data", reset);
      const closed = new Promise((resolve) => {
        socket.once("close", () => { clearTimeout(timer); resolve(); });
        socket.once("error", () => { clearTimeout(timer); resolve(); });
      });
      context.waitUntil?.(closed);
      return new Response(null, { status: 204 });
    }

    const port = await localPort();
    const body = ["GET", "HEAD"].includes(request.method) ? undefined : Buffer.from(await request.arrayBuffer());
    return await new Promise((resolve, reject) => {
      const headers = Object.fromEntries(request.headers.entries());
      delete headers["content-length"];
      delete headers["transfer-encoding"];
      delete headers["connection"];
      if (body) headers["content-length"] = String(body.length);
      const forwarded = http.request({
        host: "127.0.0.1",
        port,
        method: request.method,
        path: url.pathname + url.search,
        headers,
        agent: false,
      }, (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => {
          const out = new Headers();
          for (const [key, value] of Object.entries(response.headers)) {
            if (value !== undefined && !["connection", "transfer-encoding", "content-length", "keep-alive"].includes(key)) {
              out.set(key, Array.isArray(value) ? value.join(", ") : String(value));
            }
          }
          resolve(new Response(Buffer.concat(chunks), { status: response.statusCode || 500, headers: out }));
        });
        response.on("error", reject);
      });
      forwarded.on("error", reject);
      forwarded.end(body);
    });
  },
};
