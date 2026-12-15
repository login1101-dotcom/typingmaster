// Amazonの紹介が押されたとき、「ページを開いてから押すまでの秒数」をGoogleアナリティクスに記録する
// リンクそのものには何もしない。5秒未満＝機械かも（koukoku_5s_miman）、5秒以上＝たぶん人（koukoku_5s_ijou）
// 画面に出ている間だけ数える（ほかのタブを見ている間は止まる）
(function () {
  var seen = 0;
  var start = document.visibilityState === "visible" ? 0 : null;   // performance.now() はページを開いた時が0
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") { if (start === null) start = performance.now(); }
    else if (start !== null) { seen += performance.now() - start; start = null; }
  });
  function seconds() { return (seen + (start === null ? 0 : performance.now() - start)) / 1000; }
  function record(e) {
    if (e.type === "auxclick" && e.button !== 1) return;   // 右クリックは数えない
    var a = e.target && e.target.closest && e.target.closest('a[href*="amazon.co.jp/"], a[href*="//link.amazon/"]');
    if (!a || typeof gtag !== "function") return;
    var s = seconds();
    var box = a.closest("[id^=slot]");
    var id = (a.getAttribute("href").match(/(?:dp|link\.amazon)\/([A-Za-z0-9]+)/) || [])[1] || "";
    gtag("event", s >= 5 ? "koukoku_5s_ijou" : "koukoku_5s_miman", {
      byou: Math.round(s * 10) / 10,
      shouhin: id,
      basho: box ? box.id : "",
      transport_type: "beacon"
    });
  }
  document.addEventListener("click", record, true);
  document.addEventListener("auxclick", record, true);
})();
