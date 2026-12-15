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

async function showAds(request, env) {
  try {
    const ip = request.headers.get("cf-connecting-ip");
    const homes = await env.BOARD.get("home_nets", { type: "json", cacheTtl: 300 });
    if (!ip || !Array.isArray(homes) || !homes.length) return false;
    return !homes.includes(net(ip));
  } catch { return false; }
}

const WAKU = '<p style="font-size:13px;color:#666;margin:40px 0;text-align:center;">ここに広告が出ます</p>';

export async function onRequest({ request, env, next }) {
  const path = new URL(request.url).pathname;
  const isPage = request.method === "GET" && !path.startsWith("/api/") && (!/\.[a-z0-9]+$/i.test(path) || path.endsWith(".html"));
  if (!isPage || await showAds(request, env)) return next();

  // 外で開いたときの広告入りページが使い回されないよう、毎回新しく取る
  const req = new Request(request);
  req.headers.delete("if-none-match");
  req.headers.delete("if-modified-since");
  const res = await next(req);
  if (!(res.headers.get("content-type") || "").includes("text/html")) return res;
  const out = new HTMLRewriter()
    .on("[data-koukoku]", { element(e) { e.setInnerContent(WAKU, { html: true }); } })
    .transform(res);
  const page = new Response(out.body, out);
  page.headers.set("cache-control", "no-store");
  page.headers.delete("etag");
  return page;
}
