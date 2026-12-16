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
    d.addEventListener("toggle", function () { if (d.open) read(id, function () { return d.open; }); });
  });
  // 上から No.1〜No.5 の順に記事を並べかえる。6位から下は #番号の順のまま
  var now = "";
  function show(rank) {
    rank = rank.filter(function (id) { return list[id]; }).slice(0, 5);
    if (!rank.length || rank.join() === now || document.querySelector(".kiji[open]")) return;   // 読んでいる間は動かさない
    now = rank.join();
    var all = Object.keys(list), head = document.querySelector(".khead");
    all.forEach(function (id) { var b = list[id].querySelector(".ninki"); if (b) b.remove(); list[id].classList.remove("n3", "n5"); });
    rank.forEach(function (id, i) {
      var b = document.createElement("span"); b.className = "ninki"; b.innerHTML = "<small>人気！</small>No." + (i + 1);
      list[id].classList.add(i < 3 ? "n3" : "n5"); list[id].querySelector(".kno").after(b);
    });
    var order = rank.concat(all.filter(function (id) { return rank.indexOf(id) < 0; }));
    head.after.apply(head, order.map(function (id) { return list[id]; }));
  }
  // 前に見たときの順位ですぐ並べておき、新しい順位が届いたら直す（画面がガタッと動くのをへらす）
  try { show(JSON.parse(localStorage.getItem("neoKijiRank") || "[]")); } catch (e) {}
  fetch(API).then(function (r) { return r.json(); }).then(function (j) {
    show(j.rank || []);
    try { localStorage.setItem("neoKijiRank", JSON.stringify(j.rank || [])); } catch (e) {}
  }).catch(function () {});
})();
