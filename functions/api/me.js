// GET /api/me -> { user } or { user: null }.   DELETE /api/me -> deletes the account and all its data.
import { json, getUser, publicUser, getCookie, sessionCookie, clearCookies, COOKIE, SSO, sameOrigin } from "../_lib/session.js";
export async function onRequestGet({ request, env }) {
  const u = await getUser(env, request).catch(() => null);
  const res = json({ user: u ? publicUser(u) : null });
  // Someone signed in before the sites shared a cookie gets the shared one here.
  const old = getCookie(request, COOKIE);
  if (u && old && !getCookie(request, SSO)) res.headers.append("set-cookie", sessionCookie(request, old, 30 * 86400));
  return res;
}
export async function onRequestDelete({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
  const u = await getUser(env, request);
  if (!u) return json({ error: "unauthorised" }, 401);
  try { await env.DB.prepare("DELETE FROM favourites WHERE user_id = ?").bind(u.id).run(); } catch {}
  // Vetted keeps its account data in this database too.
  for (const t of ["vet_favourites", "vet_verify_requests", "vet_verified"])
    try { await env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(u.id).run(); } catch {}
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(u.id),
    env.DB.prepare("DELETE FROM baskets WHERE user_id = ?").bind(u.id),
    env.DB.prepare("DELETE FROM users WHERE id = ?").bind(u.id)
  ]);
  const res = json({ ok: true });
  for (const c of clearCookies(request)) res.headers.append("set-cookie", c);
  return res;
}
