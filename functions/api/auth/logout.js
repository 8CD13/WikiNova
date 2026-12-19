// POST /api/auth/logout -> ends this session.
import { json, getCookie, sha256, cookie, COOKIE, sameOrigin } from "../../_lib/session.js";
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
  const t = getCookie(request, COOKIE);
  if (t && env.DB) await env.DB.prepare("DELETE FROM sessions WHERE id_hash = ?").bind(await sha256(t)).run();
  return json({ ok: true }, 200, { "set-cookie": cookie(COOKIE, "", 0) });
}
