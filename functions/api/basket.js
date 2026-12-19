// GET /api/basket -> { basket: [...] }   PUT /api/basket { basket: [...] } -> saves the signed-in user's Label decoder basket.
import { json, getUser, sameOrigin } from "../_lib/session.js";
export async function onRequestGet({ request, env }) {
  const u = await getUser(env, request);
  if (!u) return json({ error: "unauthorised" }, 401);
  const r = await env.DB.prepare("SELECT data FROM baskets WHERE user_id = ?").bind(u.id).first();
  let b = []; try { b = r ? JSON.parse(r.data) : []; } catch {}
  return json({ basket: b });
}
export async function onRequestPut({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
  const u = await getUser(env, request);
  if (!u) return json({ error: "unauthorised" }, 401);
  const txt = await request.text();
  if (txt.length > 60000) return json({ error: "too large" }, 413);
  let b; try { b = JSON.parse(txt).basket; } catch { return json({ error: "bad json" }, 400); }
  if (!Array.isArray(b) || b.length > 30) return json({ error: "bad basket" }, 400);
  await env.DB.prepare("INSERT INTO baskets (user_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at")
    .bind(u.id, JSON.stringify(b), Math.floor(Date.now() / 1000)).run();
  return json({ ok: true });
}
