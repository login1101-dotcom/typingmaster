// 記事の番号（#1〜）と「人気！No.1〜No.5」（この30日でよく読まれた順。数える所は kiji-rank）
(function () {
  var API = "https://kiji-rank.english-phonics.workers.dev/", sent = {};
  // 5秒以上ひらいていたら「読んだ」と数える。家から見た分（広告の場所が「ここに広告が出ます」）は数えない
  function read(id, open) {
    if (location.hostname !== "typingmasterneo.com" || /ここに広告が出ます/.test((document.querySelector("[data-koukoku]") || {}).textContent)) return;
    setTimeout(function () {
      if (sent[id] || !open() || document.visibilityState !== "visible") return;
      sent[id] = 1; fetch(API, { method: "POST", body: id, keepalive: true }).catch(function () {});
    }, 5000);
  }
  var page = location.pathname.match(/^\/(article\d+)(\.html)?\/?$/);
  if (page) return read(page[1], function () { return true; });

  var list = {};
  document.querySelectorAll(".kiji").forEach(function (d, i) {
    var id = (d.dataset.src || "/article0").slice(1), b = document.createElement("span");
    b.className = "kno"; b.textContent = "#" + (i + 1);
    d.querySelector("summary").prepend(b); list[id] = d;
    // 別の記事を開いたら、前の記事は閉じる。押した題名は画面の同じ高さに残す
    d.querySelector("summary").addEventListener("click", function (e) {
      if (d.open || e.defaultPrevented) return;
      e.preventDefault();
      var y = d.getBoundingClientRect().top;
      document.querySelectorAll(".kiji[open]").forEach(function (o) { o.open = false; });
      d.open = true;
      window.scrollBy({ top: d.getBoundingClientRect().top - y, behavior: "instant" });
    });
    d.addEventListener("toggle", function () { if (d.open) read(id, function () { return d.open; }); });
  });
  // /home#kiji1 のように番号つきで来たら、その記事を開いて見せる（成長記録の「苦手なキーをなくすコツ」から）
  var hm = location.hash.match(/^#kiji(\d+)$/), hd = hm && document.querySelectorAll(".kiji")[hm[1] - 1];
  // 並び順（人気順・#1のオススメの位置）はいつもと同じまま、その記事の題名が上のメニューの下に見える所まで動かす
  function mieru() {
    if (!hd) return;
    var nav = document.querySelector(".nav"), h = nav ? nav.getBoundingClientRect().height : 0;
    window.scrollTo(0, Math.max(0, hd.getBoundingClientRect().top + window.scrollY - h - 8));
  }
  if (hd) {
    hd.open = true;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    [0, 100, 600].forEach(function (t) { setTimeout(mieru, t); });
    setTimeout(function () { hd = null; }, 4000);   // 4秒たったら、ふだんどおり（読んでいる間は並びを動かさない）
  }
  // 順位のメダル（1〜3位は金・銀・銅でリボンつき、4・5位は小さめの緑でリボンなし）
  function medal(n) {
    var C = [["#f5c518", "#d99a00", "#7a5200"], ["#cfd5db", "#9aa3ad", "#48515b"], ["#d98a4b", "#a85f25", "#5a2d0c"]][n - 1] || ["#5fb3a5", "#2f8577", "#ffffff"];
    var p = "", N = 40;
    for (var k = 0; k < N; k++) { var a = Math.PI * 2 * k / N, q = k % 2 ? 27.5 : 31; p += (k ? "L" : "M") + (32 + q * Math.sin(a)).toFixed(1) + " " + (32 - q * Math.cos(a)).toFixed(1); }
    var rb = n < 4 ? '<path d="M18 50 8 80l10-4 6 8 9-28zM46 50l10 30-10-4-6 8-9-28z" fill="#d11f3a"/>' : "";
    return '<svg viewBox="0 0 64 ' + (n < 4 ? 86 : 64) + '" role="img" aria-label="人気 ' + n + '位">' + rb + '<path d="' + p + 'Z" fill="' + C[0] + '" stroke="' + C[1] + '" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="32" r="21.5" fill="none" stroke="' + C[1] + '" stroke-width="2"/><text x="32" y="43.5" text-anchor="middle" font-size="32" font-weight="900" font-family="Arial Black, Arial, sans-serif" fill="' + C[2] + '">' + n + "</text></svg>";
  }

  // #1 の記事は、1〜5位に入っていないときに「オススメ！！」をつける（入ったらメダルになる）
  function osusume() {
    var d = list.article0; if (!d || d.querySelector(".ninki")) return;
    var p = "", N = 32;
    for (var k = 0; k < N; k++) { var a = Math.PI * 2 * k / N, q = k % 2 ? 42 : 48; p += (k ? "L" : "M") + (50 + q * Math.sin(a)).toFixed(1) + " " + (50 - q * Math.cos(a)).toFixed(1); }
    var b = document.createElement("span"); b.className = "ninki osusume";
    b.innerHTML = '<svg viewBox="0 0 100 100" role="img" aria-label="オススメ！！"><path d="' + p + 'Z" fill="#e11d48"/><g fill="#fff" font-weight="900" text-anchor="middle"><text x="50" y="52" font-size="19" textLength="74" lengthAdjust="spacingAndGlyphs">オススメ</text><text x="50" y="77" font-size="24">!!</text></g></svg>';
    d.querySelector(".kno").after(b);
  }

  // 上から No.1〜No.5 の順に記事を並べかえる。6位から下は #番号の順のまま
  var now = "";
  function show(rank) {
    rank = rank.filter(function (id) { return list[id]; }).slice(0, 5);
    if (!rank.length || rank.join() === now || (!hd && document.querySelector(".kiji[open]"))) return;   // 読んでいる間は動かさない（リンクで開いて来た直後は、いつもの並びにする）
    now = rank.join();
    var all = Object.keys(list), head = document.querySelector(".khead");
    all.forEach(function (id) { var b = list[id].querySelector(".ninki"); if (b) b.remove(); list[id].classList.remove("n3", "n5"); });
    rank.forEach(function (id, i) {
      var b = document.createElement("span"); b.className = "ninki"; b.title = "人気 " + (i + 1) + "位"; b.innerHTML = medal(i + 1);
      list[id].classList.add(i < 3 ? "n3" : "n5"); list[id].querySelector(".kno").after(b);
    });
    osusume();
    // オススメ（#1。1〜5位に入っていないとき）は、人気No.1の上に置く
    var top = list.article0 && rank.indexOf("article0") < 0 ? ["article0"] : [];
    var order = top.concat(rank, all.filter(function (id) { return rank.indexOf(id) < 0 && top.indexOf(id) < 0; }));
    head.after.apply(head, order.map(function (id) { return list[id]; }));
    mieru();
  }
  osusume();
  // 前に見たときの順位ですぐ並べておき、新しい順位が届いたら直す（画面がガタッと動くのをへらす）
  try { show(JSON.parse(localStorage.getItem("neoKijiRank") || "[]")); } catch (e) {}
  fetch(API).then(function (r) { return r.json(); }).then(function (j) {
    show(j.rank || []);
    try { localStorage.setItem("neoKijiRank", JSON.stringify(j.rank || [])); } catch (e) {}
  }).catch(function () {});
})();
