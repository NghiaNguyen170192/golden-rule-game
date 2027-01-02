import { handle, type Ctx, type Env } from "./handler.js";

/** Cloudflare Worker entry point. */
export default {
  fetch: (req: Request, env: Env, ctx: Ctx) => handle(req, env, ctx),
};
