// PUT /api/profile { avatar?: "a0".."a11", username?: string }
// Username: 3-20 letters/numbers/underscores, unique (case-insensitive), changeable once every 24 hours (first one is free).
import { json, getUser, publicUser, sameOrigin } from "../_lib/session.js";
const DAY = 86400, RESERVED = new Set(["admin", "administrator", "wikinova", "support", "moderator", "mod", "staff", "system", "root", "official", "help", "contact"]);
export async function onRequestPut({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "Forbidden." }, 403);
  const u = await getUser(env, request);
  if (!u) return json({ error: "Please sign in." }, 401);
  let b; try { b = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  const now = Math.floor(Date.now() / 1000);
  try {
    if (b.avatar !== undefined) {
      if (!/^a([0-9]|1[01])$/.test(String(b.avatar))) return json({ error: "Unknown avatar." }, 400);
      await env.DB.prepare("UPDATE users SET avatar = ? WHERE id = ?").bind(b.avatar, u.id).run();
      u.avatar = b.avatar;
      if (u.avatarImg) { await env.DB.prepare("UPDATE users SET avatar_img = NULL WHERE id = ?").bind(u.id).run(); u.avatarImg = null; }
    }
    if (b.avatarImg !== undefined) {
      // Custom picture: a small square JPEG/WebP made in the browser, stored as a data URL. Only ever shown to its owner.
      const d = b.avatarImg === null ? null : String(b.avatarImg);
      if (d !== null && (d.length > 60000 || !/^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(d))) return json({ error: "That image could not be used." }, 400);
      await env.DB.prepare("UPDATE users SET avatar_img = ? WHERE id = ?").bind(d, u.id).run();
      u.avatarImg = d;
    }
    if (b.username !== undefined) {
      const name = String(b.username).trim();
      if (!/^[A-Za-z0-9_]{3,20}$/.test(name)) return json({ error: "Usernames are 3 to 20 characters: letters, numbers and underscores only." }, 400);
      const lc = name.toLowerCase();
      if (RESERVED.has(lc)) return json({ error: "That username is not available." }, 409);
      if (u.username === name) return json({ user: publicUser(u) });
      if (u.username && u.changedAt && now < u.changedAt + DAY)
        return json({ error: "You changed your username recently.", nextAt: u.changedAt + DAY }, 429);
      const taken = await env.DB.prepare("SELECT id FROM users WHERE username_lc = ? AND id != ?").bind(lc, u.id).first();
      if (taken) return json({ error: "That username is taken." }, 409);
      try {
        await env.DB.prepare("UPDATE users SET username = ?, username_lc = ?, username_changed_at = ? WHERE id = ?").bind(name, lc, now, u.id).run();
      } catch { return json({ error: "That username is taken." }, 409); }
      u.username = name; u.changedAt = now;
    }
  } catch (e) {
    return json({ error: "Accounts need a database update (run migrate_002_profile.sql)." }, 500);
  }
  return json({ user: publicUser(u) });
}
