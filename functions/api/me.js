// GET /api/me -> { user } or { user: null }.   DELETE /api/me -> deletes the account and all its data.
import { json, getUser, getCookie, cookie, COOKIE, sameOrigin } from "../_lib/session.js";
export async function onRequestGet({ request, env }) {
  const u = await getUser(env, request).catch(() => null);
  return json({ user: u ? { email: u.email, name: u.name } : null });
}
export async function onRequestDelete({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
  const u = await getUser(env, request);
  if (!u) return json({ error: "unauthorised" }, 401);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(u.id),
    env.DB.prepare("DELETE FROM baskets WHERE user_id = ?").bind(u.id),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(u.id)
  ]);
  return json({ ok: true }, 200, { "set-cookie": cookie(COOKIE, "", 0) });
}
