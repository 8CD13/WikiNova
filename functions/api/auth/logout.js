// POST /api/auth/logout -> ends this session, and the Forever sign-in it came from.
import { json, endSession, tokens, clearCookies, sameOrigin } from "../../_lib/session.js";
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
  if (env.DB) for (const t of tokens(request)) await endSession(env, t);
  const res = json({ ok: true });
  for (const c of clearCookies(request)) res.headers.append("set-cookie", c);
  return res;
}
