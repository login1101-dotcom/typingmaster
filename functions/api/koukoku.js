// 管理人のハート：この端末で広告を 出さない（off）／出す・10分だけ（on）／おまかせ（auto）
// 家の回線からだけ受けつける
import { isHome } from "../_middleware.js";

export async function onRequestPost({ request, env }) {
  if (await isHome(request, env) !== true) return new Response("no", { status: 403 });
  let mode;
  try { mode = (await request.json()).mode; } catch { return new Response("bad", { status: 400 }); }
  const keep = { off: [0, 34560000], on: [600, null], auto: [0, 0] }[mode];   // [onの秒数, offの秒数]。nullはそのまま（10分たつと前の状態にもどる）
  if (!keep) return new Response("bad", { status: 400 });
  const h = new Headers({ "cache-control": "no-store" });
  const set = (name, sec) => h.append("set-cookie", `${name}=1; Path=/; Max-Age=${sec}; HttpOnly; Secure; SameSite=Lax`);
  set("koukoku_on", keep[0]);
  if (keep[1] !== null) set("koukoku_off", keep[1]);
  return new Response(null, { status: 204, headers: h });
}
