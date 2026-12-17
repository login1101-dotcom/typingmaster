// 上のメニューの「新着更新情報を見る」の右上に、まだ見ていない新着があれば小さく「NEW!」を出す
(function () {
  var a = document.querySelector('.nav a[href="/news"]');
  if (!a) return;
  function count(t) { return (t.match(/<span>\d{4}\.\d{1,2}\.\d{1,2}<\/span>/g) || []).length; }
  var path = location.pathname.replace(/\.html$/, "");
  if (path === "/news") {   // 新着ページを開いたら「見た」ことにする
    try { localStorage.setItem("neoNewsSeen", String(count(document.documentElement.innerHTML))); } catch (e) {}
    return;
  }
  fetch("/news", { cache: "no-cache" }).then(function (r) { return r.ok ? r : fetch("/news.html", { cache: "no-cache" }); }).then(function (r) { return r.text(); }).then(function (t) {
    var n = count(t); if (!n) return;
    var seen = localStorage.getItem("neoNewsSeen");
    var show;
    if (seen === null) {   // 初めての人：いちばん新しいお知らせが14日以内なら出す
      var m = t.match(/<span>(\d{4})\.(\d{1,2})\.(\d{1,2})<\/span>/);
      show = m && (Date.now() - new Date(+m[1], +m[2] - 1, +m[3]).getTime()) < 14 * 86400000;
    } else show = n > Number(seen);
    if (!show) return;
    a.style.position = "relative";
    var b = document.createElement("span");
    b.className = "newbadge"; b.textContent = "NEW!";
    a.appendChild(b);
  }).catch(function () {});
})();

// 中身を大きく変えたページにも「NEW!」を出す。そのページを開くと消える。14日たっても消える。
// ページを変えたら、下の日付を新しくするだけでまた出る（同じ日に2回目なら、うしろに -2 をつける）
(function () {
  var UPDATED = { "/": "2026-12-17-24", "/records": "2026-12-17-11", "/home": "2026-12-17-3", "/board": "2026-12-16-3", "/about": "2026-12-16-2" };
  var KEY = "neoPageSeen", seen = {};
  try { seen = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  var path = location.pathname.replace(/\.html$/, "").replace(/^\/index$/, "/");
  if (UPDATED[path]) {
    seen[path] = UPDATED[path];
    try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) {}
  }
  Object.keys(UPDATED).forEach(function (p) {
    if (seen[p] === UPDATED[p]) return;
    if (Date.now() - new Date(UPDATED[p].slice(0, 10) + "T00:00:00+09:00").getTime() > 14 * 86400000) return;
    var a = document.querySelector('.nav a[href="' + p + '"]');
    if (!a) return;
    a.style.position = "relative";
    var b = document.createElement("span");
    b.className = "newbadge"; b.textContent = "NEW!";
    a.appendChild(b);
  });
})();

// チャットに、まだ見ていない書きこみがあれば「書込有！」、管理人の返事があれば「返信有！」を「管理人と話す」に出す。
// 両方あるときは新しいほう。チャットを開くと消える（board.html が neoBoardSeen に「ここまで見た」を残す）。14日たっても消える。
(function () {
  if (/^\/board(\.html)?\/?$/.test(location.pathname)) return;
  var a = document.querySelector('.nav a[href="/board"]');
  if (!a) return;
  fetch("/api/board").then(function (r) { return r.json(); }).then(function (d) {
    var at = 0, word = "";
    (d.posts || []).forEach(function (p) {
      if (p.at > at) { at = p.at; word = "書込有！"; }
      if (p.reply && p.replyAt > at) { at = p.replyAt; word = "返信有！"; }
    });
    var seen = 0;
    try { seen = Number(localStorage.getItem("neoBoardSeen")) || 0; } catch (e) {}
    if (!word || at <= seen || Date.now() - at > 14 * 86400000) return;
    var b = a.querySelector(".newbadge");   // 「NEW!」が出ているときは、文字を入れかえる
    if (!b) { a.style.position = "relative"; b = document.createElement("span"); b.className = "newbadge"; a.appendChild(b); }
    b.textContent = word;
  }).catch(function () {});
})();
