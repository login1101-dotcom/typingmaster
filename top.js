/* トップの5つのタブと、腕試し。
   練習（ゲーム）の中身は game.js のまま。開いているタブだけがキーに反応する
   このブラウザに覚えるもの：neoTab＝最後に見たタブ、neoUdemeshi＝腕試しの結果（新しい順ではなく、した順） */
(function () {
  const $ = id => document.getElementById(id), waku = $("waku");
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const kiroku = (n, d) => { try { if (typeof gtag === "function") gtag("event", n, d); } catch (e) {} };
  const NAME = { syokyu: "初級1", syokyu2: "初級2", cyukyu1: "中級", jyokyu1: "上級", nihongo: "日本語 単語", bunsho: "日本語 文章", eitango: "英語 単語", eibun: "英語 文章", programming: "プログラミング", kigou: "記号" };
  const hi = d => { d = new Date(d); return `${d.getMonth() + 1}/${d.getDate()}`; };

  /* ---------- 成長のまとめ（いちばん最近に遊んだ練習の、はじめ → 今） ---------- */
  function seichou() {
    const all = load("neoRecords", {});
    let lv = load("neoLastPlayed", {}).lv;
    if (!lv || !(all[lv] || []).length) lv = Object.keys(all).filter(k => NAME[k] && (all[k] || []).length).pop();
    if (!lv || !NAME[lv]) return null;
    const futsu = all[lv].filter(r => !r.practice), rs = futsu.length ? futsu : all[lv];
    const miss = {};
    rs.slice(-10).forEach(r => Object.entries(r.miss || {}).forEach(([k, n]) => miss[k] = (miss[k] || 0) + n));
    return { lv, name: NAME[lv], n: rs.length, a: rs[0], z: rs[rs.length - 1], weak: Object.entries(miss).sort((x, y) => y[1] - x[1]).slice(0, 3).map(x => x[0]) };
  }
  const maeUde = () => load("neoUdemeshi", []).slice(-1)[0];

  /* ---------- Top ---------- */
  const Q = ["成功は挑戦の山の頂にあります", "失敗など存在しません。<br>成功するまで挑戦するだけです", "挑戦と失敗の繰り返し<br>そしてたまに訪れる成功をまとめて<wbr>人生と呼びます", "挑戦のない成功は存在しません", "失敗の先に成功があります", "同じ事の繰り返しでは変化はありません。<br>少しずつ前進しましょう"];
  let qi = Math.floor(Math.random() * Q.length);
  function drawTop() {
    const u = maeUde(), s = seichou();
    if (u) $("tuText").textContent = `前回：${NAME[u.level]}から（${hi(u.date)}）`;
    if (s) $("tsText").textContent = s.n > 1 ? `${s.name}　${s.a.speed} → ${s.z.speed}キー/秒　正解率 ${s.z.acc}%` : `${s.name}　${s.z.speed}キー/秒　正解率 ${s.z.acc}%`;
    qi = (qi + 1) % Q.length;
    $("mei").innerHTML = `「${Q[qi]}」`;
  }

  /* ---------- 成長記録 ---------- */
  function drawSeichou() {
    const s = seichou(), u = maeUde();
    const mae = u ? `<p class="mae">前回の腕試し（${hi(u.date)}）：${NAME[u.level]}から　${u.speed}キー/秒　正解率 ${u.acc}%</p>` : "";
    if (!s) {
      $("seichou").innerHTML = `<p class="big">まだ練習の記録がありません</p><p>練習をすると、ここに伸びが出ます。</p><p style="margin-top:18px"><button type="button" class="go" data-tab="${u ? "r" : "u"}">${u ? "練習をする" : "腕試しをする"}</button></p>${mae}`;
      return;
    }
    const ya = (a, z) => s.n > 1 ? `${a} → <u>${z}</u>` : z;
    $("seichou").innerHTML = `<p class="big">${s.name}　${s.n > 1 ? "はじめ → 今" : "1回目の記録"}</p><div class="nm"><div>スピード（キー/秒）<b>${ya(s.a.speed, s.z.speed)}</b></div><div>正解率（%）<b>${ya(s.a.acc, s.z.acc)}</b></div><div>苦手なキー<b>${s.weak.length ? s.weak.map(k => k.replace("<", "&lt;")).join("・") : "なし"}</b></div></div><a class="go" href="/records">あなたの成長記録をくわしく見る</a>${mae}`;
  }

  /* ---------- 腕試し：指の案内 → 3問 を4回。言葉は各レベルのお題から ---------- */
  const LV = [
    { id: "syokyu", yubi: "左右の人差し指だけで", tsukau: "人差し指だけ", q: [["ふゆ", "fu yu"], ["ぶんぐ", "bu n gu"], ["むむむ", "mu mu mu"]] },
    { id: "syokyu2", yubi: "左右の人差し指と中指で", tsukau: "人差し指と中指", q: [["ひげ", "hi ge"], ["でんき", "de n ki"], ["くち", "ku chi"]] },
    { id: "cyukyu1", yubi: "左右の人差し指と中指と薬指で", sub: "小指は「A」だけ使います", tsukau: "人差し指と中指と薬指", q: [["おに", "o ni"], ["さくら", "sa ku ra"], ["きもの", "ki mo no"]] },
    { id: "jyokyu1", yubi: "左右のすべての指で", tsukau: "すべての指", q: [["やさい", "ya sa i"], ["アプリ", "a pu ri"], ["メール", "me - ru"]] }
  ];
  const GOUKAKU = { speed: 1.3, acc: 85 };   // このレベルは「できた」とする目安（キー/秒、％）
  let ph = "hajime", lv = 0, qn = 0, m = null, typed = "", t0 = 0, st = [], hajimeta = 0, kekka = null;
  const acc = x => x.ok ? Math.round(x.ok / (x.ok + x.ng) * 100) : 0;
  const spd = x => x.ms ? Math.round(x.ok / x.ms * 10000) / 10 : 0;
  const dekita = x => spd(x) >= GOUKAKU.speed && acc(x) >= GOUKAKU.acc;

  function drawUde() {
    const kb = ph !== "kekka";
    $("kbU").hidden = !kb; $("udeSetu").hidden = ph !== "hajime";
    const box = $("ude"); box.className = kb ? "ue" : "";
    box.style.height = ph === "hajime" ? "243px" : "";   // 上の説明の1行があっても、キーボードの位置を変えない
    if (kb) {
      document.querySelectorAll("#keyboardBox .key.next").forEach(k => k.classList.remove("next"));
      applyLevelGuide(LV[lv].id);
    }
    if (ph === "hajime") {
      box.innerHTML = `<div class="naka"><p class="big">12問出題されます</p><p>手元を見ずに、指定された使う指でタイピングしてください</p><button type="button" class="go" data-ude="hajimeru">スペースキーで腕試し</button><button type="button" class="lk" data-tab="r">腕試しをしないで、練習する</button></div>`;
      return;
    }
    if (ph === "kekka") {
      const k = kekka;
      box.innerHTML = `<div class="kekka"><p>あなたは</p><div class="lvl">${NAME[k.level]}</div><p>${k.zenbu ? "全部できました。上級で速さをきたえましょう" : "から始めるのがオススメです"}</p>
        <div class="nm"><div>スピード<b>${k.speed.toFixed(1)}<small>キー/秒</small></b></div><div>正解率<b>${k.acc}<small>%</small></b></div></div>
        <table>${st.map((x, i) => { const koko = !k.zenbu && LV[i].id === k.level; return `<tr class="${koko ? "koko" : ""}"><th>${NAME[LV[i].id]}</th><td>${LV[i].tsukau}</td><td>${spd(x).toFixed(1)}キー/秒</td><td>${acc(x)}%</td><td>${dekita(x) ? "できた" : koko ? "ここから" : "これから"}</td></tr>`; }).join("")}</table>
        <button type="button" class="go" data-ude="renshu">${NAME[k.level]}を練習する</button><br><button type="button" class="mou" data-ude="hajimeru">もう一度、腕試しをする</button></div>`;
      return;
    }
    const no = lv * 3 + qn, ng = st.reduce((a, x) => a + x.ng, 0);
    const ue = `<div class="mtop"><b>${no + 1}問目 <small>/ 12問</small></b><span>${ph === "mondai" ? LV[lv].tsukau + "を使う" : ""}</span><em>まちがい ${ng}</em></div><div class="shinko">${Array.from({ length: 12 }, (_, i) => `<u class="${i < no ? "sumi" : i === no && ph === "mondai" ? "ima" : ""}"></u>`).join("")}</div>`;
    box.innerHTML = ue + (ph === "annai"
      ? `<div class="naka"><div class="anna">${LV[lv].yubi}<br>タイピングしてください</div><div class="sub">${LV[lv].sub || ""}</div><button type="button" class="go" data-ude="tsugi">スペースキーで${lv ? "つぎへ" : "スタート"}</button></div>`
      : `<div class="naka"><div class="hi">${LV[lv].q[qn][0]}</div><div class="ro"><s>${typed}</s>${m.display().replace(/\s+/g, "")}</div></div>`);
  }
  function hajimeru() { ph = "annai"; lv = qn = 0; st = LV.map(() => ({ ok: 0, ng: 0, ms: 0 })); hajimeta = performance.now(); kiroku("udemeshi_start"); drawUde(); }
  function mondai() { ph = "mondai"; m = new RomaMatcher(LV[lv].q[qn][1]); typed = ""; t0 = performance.now(); drawUde(); }
  function owari() {
    ph = "kekka";
    const i = st.findIndex(x => !dekita(x)), T = st.reduce((a, x) => ({ ok: a.ok + x.ok, ng: a.ng + x.ng, ms: a.ms + x.ms }), { ok: 0, ng: 0, ms: 0 });
    kekka = { date: new Date().toISOString(), level: LV[i < 0 ? 3 : i].id, zenbu: i < 0, speed: spd(T), acc: acc(T), lv: st.map(x => [spd(x), acc(x)]) };
    save("neoUdemeshi", JSON.stringify(load("neoUdemeshi", []).concat(kekka).slice(-100)));
    kiroku("udemeshi_owari", { level: kekka.level, byou: Math.round((performance.now() - hajimeta) / 1000) });
    drawUde();
  }
  document.addEventListener("keydown", e => {
    if (tab !== "u" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (e.repeat) return;
      if (ph === "hajime") hajimeru(); else if (ph === "annai") mondai();
      return;
    }
    if (ph !== "mondai" || e.repeat || e.key.length !== 1) return;
    const k = e.key.toLowerCase();
    if (!m.press(k)) { st[lv].ng++; drawUde(); document.querySelector("#ude .ro").classList.add("ng"); return; }
    st[lv].ok++; typed += k;
    if (!m.isDone()) return drawUde();
    st[lv].ms += performance.now() - t0;
    if (++qn < 3) return mondai();
    qn = 0;
    if (++lv < 4) { ph = "annai"; drawUde(); } else owari();
  });

  /* ---------- タブの切りかえ ---------- */
  let tab = waku.dataset.tab;
  window.neoTab = () => tab;
  function show(t) {
    if (window.neoPlaying && neoPlaying()) {   // ゲームの途中：ページを開き直す（それまでの分は、ページを離れたときと同じように記録される）
      save("neoTab", t); location.href = "/"; return;
    }
    if (tab === "u" && t !== "u" || t === "u" && tab !== "u") {
      if (ph !== "kekka" || t === "u") { ph = "hajime"; lv = qn = 0; }
    }
    tab = t; waku.dataset.tab = t; save("neoTab", t);
    document.querySelectorAll(".t5 button").forEach(b => { const on = b.dataset.tab === t; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    if (t === "u") { neoToStart(); $("kbU").appendChild($("kbCard")); drawUde(); }
    if (t === "r") { $("kbR").appendChild($("kbCard")); neoApplyBg(); }
    if (t === "t") drawTop();
    if (t === "s") drawSeichou();
    scrollTo(0, 0);
  }
  document.querySelector(".game-wrap").addEventListener("click", e => {
    const b = e.target.closest("[data-tab], [data-ude]");
    if (!b || b === waku) return;
    b.blur();
    const d = b.dataset;
    if (d.tab) { show(d.tab); kiroku("tab_hiraku", { tab: { t: "top", u: "udemeshi", r: "renshu", s: "seichou", k: "kiji" }[d.tab] }); }
    else if (d.ude === "hajimeru") hajimeru();
    else if (d.ude === "tsugi") mondai();
    else if (d.ude === "renshu") { const l = kekka.level; show("r"); neoSetLevel(l); }
  });
  document.querySelector('.nav a[href="/"]').addEventListener("click", e => { e.preventDefault(); show("t"); });

  // 記事の3つの見出しのルーレット。data-pos は 0＝まん中、1＝下、2＝上
  const its = document.querySelectorAll(".drum .it"), panes = document.querySelectorAll(".panes .pane");
  function turn(sel) {
    its.forEach((it, i) => {
      const was = it.dataset.pos, pos = String((i - sel + 3) % 3);
      it.classList.toggle("ura", !!was && was !== pos && was !== "0" && pos !== "0");
      it.dataset.pos = pos;
      it.firstElementChild.setAttribute("aria-pressed", pos === "0");
      panes[i].classList.toggle("on", pos === "0");
    });
  }
  its.forEach((it, i) => it.firstElementChild.onclick = () => turn(i));
  turn(0);

  window.addEventListener("DOMContentLoaded", () => { if (tab !== "r") show(tab); });
})();
