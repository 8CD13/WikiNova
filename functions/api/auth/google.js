// GET /api/auth/google -> starts Google sign-in (authorisation-code flow).
import { rand, cookie } from "../../_lib/session.js";
export async function onRequestGet({ request, env }) {
  if (!env.GOOGLE_CLIENT_ID) return new Response("Sign-in is not configured", { status: 503 });
  const url = new URL(request.url), state = rand(16);
  const p = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: url.origin + "/api/auth/google/callback",
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account"
  });
  const headers = new Headers({ location: "https://accounts.google.com/o/oauth2/v2/auth?" + p, "cache-control": "no-store" });
  headers.append("set-cookie", cookie("wn_oauth", state, 600));
  const vetted = url.searchParams.get("next") === "vetted";
  headers.append("set-cookie", cookie("wn_next", vetted ? "vetted" : "", vetted ? 600 : 0));
  return new Response(null, { status: 302, headers });
}
