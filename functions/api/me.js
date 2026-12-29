// GET /api/me -> { user } or { user: null }. Profiles are changed, and accounts deleted, on Forever Hub (8cd.org).
import { json, getUser, publicUser, getCookie, sessionCookie, COOKIE, SSO } from "../_lib/session.js";
export async function onRequestGet({ request, env }) {
  const u = await getUser(env, request).catch(() => null);
  const res = json({ user: u ? publicUser(u) : null });
  // Someone signed in before the sites shared a cookie gets the shared one here.
  const old = getCookie(request, COOKIE);
  if (u && old && !getCookie(request, SSO)) res.headers.append("set-cookie", sessionCookie(request, old, 30 * 86400));
  return res;
}
