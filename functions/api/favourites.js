// Saved Open Food Facts products.  GET -> { items }   PUT { code, name, brand, nova } -> add   DELETE ?code=... -> remove
import { json, getUser, sameOrigin } from "../_lib/session.js";
const MAX = 100;
export async function onRequestGet({ request, env }) {
  const u = await getUser(env, request);
  if (!u) return json({ error: "unauthorised" }, 401);
  try {
    const r = await env.DB.prepare("SELECT code, name, brand, nova FROM favourites WHERE user_id = ? ORDER BY created_at DESC").bind(u.id).all();
    return json({ items: r.results || [] });
  } catch { return json({ items: [] }); }
}
export async function onRequestPut({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
  const u = await getUser(env, request);
  if (!u) return json({ error: "unauthorised" }, 401);
  let b; try { b = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  const code = String(b.code || "");
  if (!/^\d{6,14}$/.test(code)) return json({ error: "bad code" }, 400);
  const name = String(b.name || "").slice(0, 160), brand = String(b.brand || "").slice(0, 120), nova = Math.max(0, Math.min(4, parseInt(b.nova) || 0));
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM favourites WHERE user_id = ?").bind(u.id).first();
  if (n && n.n >= MAX) return json({ error: "Favourites are full (100)." }, 400);
  await env.DB.prepare("INSERT INTO favourites (user_id, code, name, brand, nova, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, code) DO UPDATE SET name = excluded.name, brand = excluded.brand, nova = excluded.nova")
    .bind(u.id, code, name, brand, nova, Math.floor(Date.now() / 1000)).run();
  return json({ ok: true });
}
export async function onRequestDelete({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
  const u = await getUser(env, request);
  if (!u) return json({ error: "unauthorised" }, 401);
  const code = new URL(request.url).searchParams.get("code") || "";
  await env.DB.prepare("DELETE FROM favourites WHERE user_id = ? AND code = ?").bind(u.id, code).run();
  return json({ ok: true });
}
