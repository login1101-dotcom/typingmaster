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
    var id = (d.dataset.src || "/article0").slice(1), box = document.createElement("span");
    box.className = "kno"; box.innerHTML = "<b>#" + (i + 1) + "</b>";
    d.querySelector("summary").prepend(box); list[id] = box;
    d.addEventListener("toggle", function () { if (d.open) read(id, function () { return d.open; }); });
  });
  fetch(API).then(function (r) { return r.json(); }).then(function (j) {
    (j.rank || []).forEach(function (id, i) {
      if (!list[id]) return;
      var b = document.createElement("i"); b.textContent = "人気！No." + (i + 1); list[id].append(b);
    });
  }).catch(function () {});
})();
