// 家から見たときは、広告を最初からページに入れない（かわりに「ここに広告が出ます」の枠だけ出す）
// 家の番号（IPアドレス）は Cloudflare KV（BOARD）の "home_nets" にしまってある。ここには書かない
//   例：["203.0.113.5", "2001:db8:1:2"]  … IPv6は前半4つ分で見くらべる
// 番号を確かめられないときも、広告は出さない
// 広告の枠の目じるしは HTML の data-koukoku。広告のコードやリンクは変えない

// IPv6は前半4つ分（家の回線の分）にそろえる。IPv4はそのまま
export function net(ip) {
  if (!ip.includes(":")) return ip;
  const [a, b] = ip.toLowerCase().split("::");
  const head = a ? a.split(":") : [];
  if (b !== undefined) {
    const tail = b ? b.split(":") : [];
    while (head.length + tail.length < 8) head.push("0");
    head.push(...tail);
  }
  return head.slice(0, 4).map(x => parseInt(x, 16).toString(16)).join(":");
}

// 家の回線からか。 true / false / null（確かめられない）
export async function isHome(request, env) {
  try {
    const ip = request.headers.get("cf-connecting-ip");
    const homes = await env.BOARD.get("home_nets", { type: "json", cacheTtl: 300 });
    if (!ip || !Array.isArray(homes) || !homes.length) return null;
    return homes.includes(net(ip));
  } catch { return null; }
}

// 管理人のハート（/board のメールの欄の右。だれにも見えるが、ボタンになるのは家から開いたときだけ）で選んだもの
//   koukoku_on=1（10分で消える）→ 出す ／ koukoku_off=1 → 出さない ／ どちらもなし → おまかせ
export function choice(request) {
  const c = request.headers.get("cookie") || "";
  if (/(^|;\s*)koukoku_on=1(;|$)/.test(c)) return "on";
  if (/(^|;\s*)koukoku_off=1(;|$)/.test(c)) return "off";
  return "auto";
}

const WAKU = '<p style="font-size:13px;color:#666;margin:40px 0;text-align:center;">ここに広告が出ます</p>';

// 赤いハートの数で選ぶ（文字は出さない）：1つ＝出さない、2つ＝おまかせ、3つ＝出す（10分）
function hearts(now) {
  const modes = ["off", "auto", "on"], n = modes.indexOf(now) + 1;
  const b = (mode, i) => `<button type="button" data-mode="${mode}" aria-label="${i + 1}" aria-pressed="${now === mode}" style="border:none;background:none;cursor:pointer;padding:0 10px;font-size:22px;line-height:1.2;color:${i < n ? "#e11d48" : "#d1d5db"};">♥</button>`;
  return `<div style="text-align:center;">${modes.map(b).join("")}<p id="heartMsg" style="font-size:12px;color:#666;margin:0;"></p></div>
<script>document.querySelectorAll("[data-mode]").forEach(function (b) { b.onclick = function () {
  fetch("/api/koukoku", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode: b.dataset.mode }) })
    .then(function (r) { if (!r.ok) throw 0; location.reload(); })
    .catch(function () { document.getElementById("heartMsg").textContent = "切りかえできませんでした"; });
}; });</script>`;
}

export async function onRequest({ request, env, next }) {
  const path = new URL(request.url).pathname;
  const isPage = request.method === "GET" && !path.startsWith("/api/") && (!/\.[a-z0-9]+$/i.test(path) || path.endsWith(".html"));
  if (!isPage) return next();

  const home = await isHome(request, env);
  const now = choice(request);
  const hide = now === "on" ? false : now === "off" ? true : home !== false;   // おまかせ：よその人とわかったときだけ出す
  const heart = home === true && /^\/board(\.html)?\/?$/.test(path);
  if (!hide && !heart) return next();

  // 外で開いたときの広告入りページが使い回されないよう、毎回新しく取る
  const req = new Request(request);
  req.headers.delete("if-none-match");
  req.headers.delete("if-modified-since");
  const res = await next(req);
  if (!(res.headers.get("content-type") || "").includes("text/html")) return res;
  const rw = new HTMLRewriter();
  if (hide) rw.on("[data-koukoku]", { element(e) { e.setInnerContent(WAKU, { html: true }); } });
  if (heart) rw.on("[data-heart]", { element(e) { e.setInnerContent(hearts(now), { html: true }); } });
  if (heart) rw.on("[data-henji]", { element(e) { e.setInnerContent('<button type="button">管理人で書き込む</button>', { html: true }); } });   // 家から見たときだけ、管理人の画面への入口
  const out = rw.transform(res);
  const page = new Response(out.body, out);
  page.headers.set("cache-control", "no-store");
  page.headers.delete("etag");
  return page;
}
