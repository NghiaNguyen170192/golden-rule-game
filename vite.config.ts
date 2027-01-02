import { defineConfig, loadEnv, type Plugin } from "vite";

/** `npm run dev` runs the AI proxy itself when OPENAI_API_KEY is in .env (never committed). */
function devProxy(env: Record<string, string>): Plugin {
  return {
    name: "mam-dev-proxy",
    configureServer(server) {
      server.middlewares.use("/api/ai", async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const { handle } = await server.ssrLoadModule("/server/handler.ts");
        const origin = `http://${req.headers.host}`;
        const out: Response = await handle(
          new Request(`${origin}/api/ai${req.url}`, {
            method: req.method,
            headers: { "content-type": "application/json", origin: req.headers.origin ?? origin },
            body: req.method === "POST" ? Buffer.concat(chunks) : undefined,
          }),
          { OPENAI_API_KEY: env.OPENAI_API_KEY, OPENAI_MODEL: env.OPENAI_MODEL, OPENAI_EFFORT: env.OPENAI_EFFORT, ALLOWED_ORIGINS: origin },
          { waitUntil: () => {} },
        );
        res.writeHead(out.status, Object.fromEntries(out.headers));
        res.end(await out.text());
      });
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // Only VITE_* values reach the browser. The OpenAI key must never be one of them.
  if (Object.keys(env).some((k) => k.startsWith("VITE_") && /OPENAI|API_KEY|SECRET/i.test(k))) {
    throw new Error("A secret is named VITE_*: it would be published inside the game. Rename it.");
  }
  if (command === "serve" && env.OPENAI_API_KEY) process.env.VITE_AI_URL ??= "/api/ai";
  return { base: "./", server: { port: 5180, strictPort: true }, plugins: [devProxy(env)] };
});
