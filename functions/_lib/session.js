// Shared helpers for account sessions (Cloudflare Pages Functions + D1). Accounts are Forever Accounts, managed at 8cd.org.
// Needs: D1 binding "DB". Sessions are random 256-bit tokens; only their SHA-256 hash is stored.
export const COOKIE = "wn_s";      // the original cookie, this host only
export const SSO = "wn_sso";       // covers wikinova.uk and its subdomains, so Vetted shares the sign-in
const DAYS = 30;
const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const sha256 = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
export const rand = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const json = (o, s = 200, h = {}) =>
  new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...h } });
export const getCookie = (req, name) => {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : "";
};
export const cookie = (name, val, maxAge) =>
  `${name}=${encodeURIComponent(val)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
const onDomain = (req) => /(^|\.)wikinova\.uk$/.test(new URL(req.url).hostname);
export const sessionCookie = (req, token, maxAge) =>
  onDomain(req) ? cookie(SSO, token, maxAge) + "; Domain=wikinova.uk" : cookie(COOKIE, token, maxAge);
// Set-Cookie headers that sign this browser out.
export const clearCookies = (req) => [cookie(COOKIE, "", 0), ...(onDomain(req) ? [cookie(SSO, "", 0) + "; Domain=wikinova.uk"] : [])];
export const tokens = (req) => [getCookie(req, SSO), getCookie(req, COOKIE)].filter(Boolean);
// from: a used sso_codes row. Its family ties this session to the Forever sign-in, so signing out of one ends them all.
export async function createSession(env, from) {
  const token = rand(32), t = Math.floor(Date.now() / 1000);
  await env.DB.prepare("INSERT INTO sessions (id_hash, user_id, expires_at, family, app, device, created_at) VALUES (?, ?, ?, ?, 'wikinova', ?, ?)")
    .bind(await sha256(token), from.user_id, t + DAYS * 86400, from.family, from.device, t).run();
  return { token, maxAge: DAYS * 86400 };
}
// Ends a session and every other one from the same Forever sign-in.
export async function endSession(env, token) {
  const h = await sha256(token);
  await env.DB.prepare("DELETE FROM sessions WHERE id_hash = ?1 OR family = (SELECT family FROM sessions WHERE id_hash = ?1)").bind(h).run();
}
// Returns { id, email, name, username, avatar, avatarImg } or null.
export async function getUser(env, req) {
  if (!env.DB) return null;
  for (const t of tokens(req)) {
    const u = await env.DB.prepare(
      "SELECT u.id, u.email, u.name, u.username, u.avatar, u.avatar_img AS avatarImg FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ? AND s.expires_at > ?"
    ).bind(await sha256(t), Math.floor(Date.now() / 1000)).first();
    if (u) return u;
  }
  return null;
}
export const publicUser = (u) => ({ email: u.email, name: u.name, username: u.username || null, avatar: u.avatar || null, img: u.avatarImg || null });
// Reject cross-site state-changing requests.
export const sameOrigin = (req) => {
  const o = req.headers.get("origin");
  return !o || o === new URL(req.url).origin;
};
