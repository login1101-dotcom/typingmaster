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
  function show(rank) {
    rank.slice(0, 5).forEach(function (id, i) {
      var d = list[id]; if (!d) return;
      var b = document.createElement("span"); b.className = "ninki"; b.innerHTML = "<small>人気！</small>No." + (i + 1);
      d.classList.add(i < 3 ? "n3" : "n5"); d.querySelector(".kno").after(b);
    });
  }
  // /home?mihon … 人数がたまる前に、見た目だけ確かめるための見本の順位
  if (/[?&]mihon/.test(location.search)) return show(["article11", "article7", "article0", "article3", "article12"]);
  fetch(API).then(function (r) { return r.json(); }).then(function (j) { show(j.rank || []); }).catch(function () {});
})();
