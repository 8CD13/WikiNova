// GET /api/auth/callback?code=&state= -> swaps Forever Hub's single-use code for a WikiNova session.
import { getCookie, cookie, createSession, sessionCookie, sha256 } from "../../_lib/session.js";
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams, code = q.get("code"), state = q.get("state");
  const back = (result, ...cookies) => {
    const h = new Headers({ location: "/?signin=" + result, "cache-control": "no-store" });
    for (const c of [cookie("wn_oauth", "", 0), ...cookies]) h.append("set-cookie", c);
    return new Response(null, { status: 302, headers: h });
  };
  if (!state || state !== getCookie(request, "wn_oauth")) return back("failed");
  if (q.get("error")) return back("cancelled");
  // Deleting the row as it is read makes the code work once.
  const from = code && await env.DB.prepare("DELETE FROM sso_codes WHERE code_hash = ? AND app = 'wikinova' AND expires_at > ? RETURNING user_id, family, device")
    .bind(await sha256(code), Math.floor(Date.now() / 1000)).first();
  if (!from) return back("failed");
  const s = await createSession(env, from);
  return back("ok", sessionCookie(request, s.token, s.maxAge));
}
