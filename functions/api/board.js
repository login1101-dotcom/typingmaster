// 掲示板「管理人と話す」 /api/board
// 書き込みは Cloudflare KV（BOARD）の "posts" に配列でためる
// GET  : 一覧
// POST : {name, body, website(空のはず)} … 新しい書き込み
//        {pass, action:"reply"|"status"|"delete"|"post", id, reply, status, body} … 管理人だけ

const KEY = "posts";
const STATUS = ["受付", "検討中", "対応しました", "見送り"];
const NG = ["http", "www.", ".com", ".jp", "死ね", "殺す", "ころす", "しね", "fuck", "porn", "セフレ", "出会い"];

// 管理人になりすます名前（全角・空白・見えない文字を入れても同じとみなす）
export const niseName = n => /管理人|管理者|運営|admin/i.test(String(n || "").normalize("NFKC").replace(/[\s\p{Cf}\p{P}\p{S}]/gu, ""));

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

async function load(env) {
  return (await env.BOARD.get(KEY, "json")) || [];
}
async function save(env, posts) {
  await env.BOARD.put(KEY, JSON.stringify(posts));
}
const clean = (s, max) => String(s || "").replace(/\r\n?/g, "\n").trim().slice(0, max);
const pub = p => ({ id: p.id, name: p.name, body: p.body, at: p.at, admin: !!p.admin, status: p.status, reply: p.reply || "", replyAt: p.replyAt || null });

export async function onRequestGet({ env }) {
  const posts = await load(env);
  return json({ posts: posts.slice().sort((a, b) => b.at - a.at).map(pub), statuses: STATUS });
}

export async function onRequestPost({ request, env }) {
  let d;
  try { d = await request.json(); } catch { return json({ error: "送信の形がおかしいです" }, 400); }

  // ---- 管理人 ----
  if (d.pass !== undefined) {
    if (!env.ADMIN_PASS || d.pass !== env.ADMIN_PASS) return json({ error: "パスワードがちがいます" }, 403);
    const posts = await load(env);
    if (d.action === "check") return json({ ok: true });
    if (d.action === "post") {
      const body = clean(d.body, 1000);
      if (!body) return json({ error: "本文が空です" }, 400);
      posts.push({ id: crypto.randomUUID(), name: "管理人", body, at: Date.now(), admin: true, status: "" });
      await save(env, posts);
      return json({ ok: true });
    }
    const p = posts.find(x => x.id === d.id);
    if (!p) return json({ error: "書き込みが見つかりません" }, 404);
    if (d.action === "delete") {
      await save(env, posts.filter(x => x.id !== d.id));
      return json({ ok: true });
    }
    if (d.action === "reply") {
      p.reply = clean(d.reply, 1000);
      p.replyAt = p.reply ? Date.now() : null;
    }
    if (d.action === "status") {
      if (!STATUS.includes(d.status)) return json({ error: "札の名前がおかしいです" }, 400);
      p.status = d.status;
    }
    await save(env, posts);
    return json({ ok: true });
  }

  // ---- ふつうの書き込み ----
  if (d.website) return json({ ok: true }); // 機械の書き込み（見えない欄が埋まっている）は黙って捨てる
  const name = clean(d.name, 20) || "名無しさん";
  if (niseName(name)) return json({ error: "「管理人」などの名前は使えません" }, 400);
  const body = clean(d.body, 500);
  if (body.length < 3) return json({ error: "3文字以上で書いてください" }, 400);
  const low = (name + " " + body).toLowerCase();
  if (NG.some(w => low.includes(w))) return json({ error: "使えない言葉（URLなど）が入っています" }, 400);

  // 同じ人の連続書き込みを止める（60秒）
  const ip = request.headers.get("cf-connecting-ip") || "x";
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip)))]
    .slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
  if (await env.BOARD.get("rl:" + h)) return json({ error: "続けて書き込むには、1分ほど待ってください" }, 429);
  await env.BOARD.put("rl:" + h, "1", { expirationTtl: 60 });

  const posts = await load(env);
  posts.push({ id: crypto.randomUUID(), name, body, at: Date.now(), status: "受付" });
  if (posts.length > 1000) posts.splice(0, posts.length - 1000);
  await save(env, posts);
  return json({ ok: true });
}
