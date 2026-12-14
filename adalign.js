// 左右の広告の上はしを、まん中の最初の箱（枠や色のある箱）の上はしにそろえる
(function () {
  function visibleBox(el) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const r = el.getBoundingClientRect();
    if (r.height < 20 || r.width < 100) return false;
    const border = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none" && !/rgba\(.*,\s*0\)$/.test(cs.borderTopColor);
    const bg = cs.backgroundColor && cs.backgroundColor !== "transparent" && !/rgba\(.*,\s*0\)$/.test(cs.backgroundColor) && cs.backgroundColor !== "rgb(255, 255, 255)";
    const shadow = cs.boxShadow && cs.boxShadow !== "none";
    return border || bg || shadow;
  }
  function firstBox(center) {
    const all = center.querySelectorAll("*");
    for (const el of all) if (visibleBox(el)) return el;
    return null;
  }
  function contentTop(center) {
    let t = Infinity;
    for (const el of center.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.width > 0 && getComputedStyle(el).visibility !== "hidden") { t = Math.min(t, r.top); }
    }
    return t === Infinity ? center.getBoundingClientRect().top : t;
  }
  function align() {
    document.querySelectorAll(".three-col").forEach(row => {
      const kids = [...row.children];
      const center = kids.find(k => !k.classList.contains("side-ad"));
      if (!center) return;
      // 目印があればそれ。なければ、まん中のいちばん上の箱（タイトルの下まで）。箱がなければ、まん中の書き出し
      let target = center.querySelector("[data-adtop]");
      if (!target) {
        const box = visibleBox(center) ? center : firstBox(center);
        const top0 = contentTop(center);
        target = (box && box.getBoundingClientRect().top - top0 <= 80) ? box : null;
        if (!target) target = { getBoundingClientRect: () => ({ top: top0 }) };
      }
      row.querySelectorAll(":scope > .side-ad").forEach(ad => {
        const first = ad.firstElementChild;
        if (!first || getComputedStyle(ad).display === "none") return;
        first.style.marginTop = "";
        const base = parseFloat(getComputedStyle(first).marginTop) || 0;
        const diff = target.getBoundingClientRect().top - first.getBoundingClientRect().top;
        if (Math.abs(diff) > 300) return;  // 広告が下に回っている（せまい画面）ときは何もしない
        first.style.marginTop = Math.round(base + diff) + "px";   // 小数を切って、ページによる 1px のずれをなくす
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", align); else align();
  window.addEventListener("load", align);
  window.addEventListener("resize", align);
  if (document.fonts) document.fonts.ready.then(align);
})();
