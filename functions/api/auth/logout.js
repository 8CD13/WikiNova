// POST /api/auth/logout -> ends this session.
import { json, sha256, tokens, clearCookies, sameOrigin } from "../../_lib/session.js";
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
  if (env.DB) for (const t of tokens(request)) await env.DB.prepare("DELETE FROM sessions WHERE id_hash = ?").bind(await sha256(t)).run();
  const res = json({ ok: true });
  for (const c of clearCookies(request)) res.headers.append("set-cookie", c);
  return res;
}
