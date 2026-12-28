// GET /api/auth/google/callback -> finishes sign-in, creates/updates the user, sets the session cookie.
import { getCookie, cookie, createSession, sessionCookie, rand } from "../../../_lib/session.js";
const bad = (m) => new Response(m, { status: 400, headers: { "cache-control": "no-store" } });
export async function onRequestGet({ request, env }) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.DB) return new Response("Sign-in is not configured", { status: 503 });
  const url = new URL(request.url);
  const code = url.searchParams.get("code"), state = url.searchParams.get("state");
  // Sign-in started on Vetted goes back there. Only this fixed address: never one taken from the request.
  const home = getCookie(request, "wn_next") === "vetted" ? "https://vetted.wikinova.uk" : url.origin;
  if (url.searchParams.get("error")) return Response.redirect(home + "/?signin=cancelled", 302);
  if (!code || !state || state !== getCookie(request, "wn_oauth")) return bad("Sign-in failed (state mismatch). Please try again.");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: url.origin + "/api/auth/google/callback", grant_type: "authorization_code"
    })
  });
  if (!r.ok) return bad("Sign-in failed (token exchange). Please try again.");
  const { id_token } = await r.json();
  let c;
  try {
    // The token came straight from Google over TLS in exchange for our secret, so its claims can be trusted;
    // we still check audience, issuer, expiry and email verification.
    const b = id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (x) => x.charCodeAt(0))));
  } catch { return bad("Sign-in failed (bad token)."); }
  if (c.aud !== env.GOOGLE_CLIENT_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(c.iss) || c.exp * 1000 < Date.now() || !c.sub || !c.email || c.email_verified === false)
    return bad("Sign-in failed (token check).");
  const now = Math.floor(Date.now() / 1000);
  let u = await env.DB.prepare("SELECT id FROM users WHERE google_sub = ?").bind(c.sub).first();
  if (!u) {
    const id = rand(12);
    await env.DB.prepare("INSERT INTO users (id, google_sub, email, name, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(id, c.sub, c.email, c.name || "", now, now).run();
    u = { id };
  } else {
    await env.DB.prepare("UPDATE users SET email = ?, name = ?, last_login = ? WHERE id = ?").bind(c.email, c.name || "", now, u.id).run();
  }
  await env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now).run();
  const s = await createSession(env, u.id);
  const h = new Headers({ location: home + "/?signin=ok", "cache-control": "no-store" });
  h.append("set-cookie", sessionCookie(request, s.token, s.maxAge));
  h.append("set-cookie", cookie("wn_next", "", 0));
  h.append("set-cookie", cookie("wn_oauth", "", 0));
  return new Response(null, { status: 302, headers: h });
}
