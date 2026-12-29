// GET /api/auth/start -> asks Forever Hub (8cd.org) who this is. The answer comes back to ./callback.js.
import { rand, cookie } from "../../_lib/session.js";
export function onRequestGet() {
  const state = rand(16);
  return new Response(null, { status: 302, headers: {
    location: "https://8cd.org/authorize?app=wikinova&state=" + state,
    "cache-control": "no-store", "set-cookie": cookie("wn_oauth", state, 600)
  } });
}
