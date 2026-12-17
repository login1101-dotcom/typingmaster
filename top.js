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

  /* ---------- Top ---------- */
  const Q = ["成功は挑戦の山の頂にあります", "失敗など存在しません<br>成功するまで挑戦するだけです", "挑戦と失敗の繰り返し<br>そしてたまに訪れる成功をまとめて<wbr>人生と呼びます", "挑戦のない成功は存在しません", "成功は、失敗の壁の向こう側にある", "同じ事の繰り返しでは変化はありません。<br>少しずつ前進しましょう"];
  let qi = Math.floor(Math.random() * Q.length);
  function drawTop() {
    qi = (qi + 1) % Q.length;
    $("mei").innerHTML = Q[qi];
    // 最後に練習したレベルで、今日何回・通算何日やったか（記録がない人には出さない）
    const KY = { syokyu: "初級1 人差指のみ", syokyu2: "初級2 人中", cyukyu1: "中級 人中薬小少", jyokyu1: "上級 人中薬小", nihongo: "日本語 単語", bunsho: "日本語 文章", eitango: "英語 単語", eibun: "英語 文章", programming: "プログラミング", kigou: "記号" };
    // 今日練習したレベルを全部（最近やった順）と、レベルごとの回数・時間。今日まだなら、最後に練習したレベルを0回で出す
    // 練習時間：記録した時間（ms）。ない古い回は制限時間の設定（∞の回は0）。通算には腕試しの時間も入れる
    const all = load("neoRecords", {}), kyo = new Date().toDateString(), hiOf = r => new Date(r.date).toDateString();
    const msOf = r => r.ms > 0 ? r.ms : r.time > 0 ? r.time * 1000 : 0;
    const kyoLv = Object.keys(KY).map(id => { const t = (all[id] || []).filter(r => hiOf(r) === kyo); return [id, t.length, t.reduce((a, r) => a + msOf(r), 0), t.length ? Math.max(...t.map(r => +new Date(r.date))) : 0]; })
      .filter(x => x[1] > 0);   // 並びは 初級1→初級2→中級→上級→… の順（KYの順）
    const last = load("neoLastPlayed", {}).lv;
    if (!kyoLv.length && KY[last] && (all[last] || []).length) kyoLv.push([last, 0, 0]);
    const ude = load("neoUdemeshi", []), zen = Object.keys(KY).flatMap(id => all[id] || []).concat(ude);
    const hibi = new Set(zen.map(hiOf)).size;
    const kyoMs = kyoLv.reduce((a, x) => a + x[2], 0) + ude.filter(r => hiOf(r) === kyo).reduce((a, r) => a + msOf(r), 0), zenMs = zen.reduce((a, r) => a + msOf(r), 0);
    const fun = ms => { if (ms > 0 && ms < 3600000) { const t = Math.round(ms / 1000), m = Math.floor(t / 60), s = t % 60; return (m ? m + "分" : "") + (s || !m ? s + "秒" : ""); } const m = Math.floor(ms / 60000), h = Math.floor(m / 60); return h ? `${h}時間${m % 60 ? (m % 60) + "分" : ""}` : `${m}分`; };
    const MOKU = [[10, "基本習得"], [30, "中級者"], [50, "上級"]], nx = MOKU.find(([h]) => zenMs < h * 3600000);
    const nokori = nx ? nx[0] * 3600000 - zenMs : 0, heikin = hibi ? zenMs / hibi : 0;   // 1日平均＝練習した日の平均
    const nichi = heikin >= 60000 ? Math.ceil(nokori / heikin) : 0, tuki = nichi >= 45 ? `<span>（約${Math.round(nichi / 30)}か月）</span>` : "";
    const moku = nx ? `<span>${nx[0] === 10 ? "平均達成時間（10時間）到達まで" : `${nx[1]}（${nx[0]}時間）達成まで`}　あと</span> <b>${fun(Math.ceil(nokori / 60000) * 60000)}</b><span>です！</span>`
      + (nichi ? `<span class="pace"><span>今のペース（1日</span> <b>${fun(Math.round(heikin / 60000) * 60000)}</b><span>）なら　あと</span> <b>${nichi}日</b>${tuki}</span>` : "") : `<span>上級（50時間）達成！</span>`;
    const k = $("kyou");
    k.style.fontSize = "";
    // 左：今日（レベルごとの表）　右：通算　下：次の目安まで
    k.innerHTML = kyoLv.length ? `<span class="kyw"><span class="kyl"><span class="kyh">今日は</span><span class="kyt">${kyoLv.map(([id, n, ms]) => { const [kyu, ...yubi] = KY[id].split(" "); return `${yubi.length ? `<span class="kn">${kyu}</span><span class="kn">${yubi.join(" ")}</span>` : `<span class="kn" style="grid-column:span 2">${kyu}</span>`}<span>で<span class="kc">${n}</span>回</span><span class="kt">${fun(ms)}</span>`; }).join("")}<span class="ksen"></span><span class="kn">合計</span><span></span><span></span><span class="kt"><b>${fun(kyoMs)}</b></span></span><span class="kyh">挑戦しました！</span></span>`
      + `<span class="kyr"><span class="kyh">通算では</span><span class="kyb kyb2"></span><span><span>挑戦時間は</span> <b>${fun(zenMs)}</b><span>になりました！</span></span><span class="kyb"></span><span><span>継続日数は</span> <b>${hibi}日</b><span>になりました！</span></span></span></span><span class="moku">${moku}</span>` : "";
    // 名言と同じ大きさ。たくさんのレベルをやって入りきらないときだけ、少しずつ小さくする
    const mei = k.parentElement;
    const fit = () => {
      k.style.fontSize = ""; mei.style.height = "";
      // 下の余白も使う：枠（waku）の下まで箱をのばし、字は24pxから入るところまで小さくする
      const w = $("waku"), pt = mei.parentElement;
      // 箱は、外の枠の下か画面の下の、近いほうまで（画面の下で見切れないように）
      if (mei.offsetHeight && innerWidth > 768) { const yo = Math.min(w.getBoundingClientRect().bottom - 7, innerHeight - 6) - pt.getBoundingClientRect().bottom; if (yo > 0) mei.style.height = (mei.offsetHeight + yo) + "px"; }
      k.style.fontSize = "26px";
      // 入らなければ14pxまで小さくする。それでも入らない日だけ箱を下にのばす
      const yoko = () => k.scrollWidth > k.clientWidth + 1 || k.offsetWidth > mei.clientWidth - 20;
      // 「継続日数は〜」の下のすきまを倍に（今のすきまと同じだけ下をあける）
      const zoku = k.querySelector(".kyr > span:last-child"), moku = k.querySelector(".moku");
      const bai = () => { if (!zoku || !moku) return; zoku.style.marginBottom = ""; const fs = parseFloat(getComputedStyle(k).fontSize), mt = parseFloat(getComputedStyle(moku).marginTop) || 0, g = Math.min(moku.getBoundingClientRect().top - zoku.getBoundingClientRect().bottom, fs * 2); if (g > 0) zoku.style.marginBottom = (2 * g - mt) + "px"; };   // レベルが多い日に広がりすぎないよう、元のすきまは2行ぶんまでで計算
      let px = 26; bai();
      while (px > 13 && mei.offsetHeight && (mei.scrollHeight > mei.clientHeight + 1 || yoko())) { px -= 0.5; k.style.fontSize = px + "px"; bai(); }
      if (mei.scrollHeight > mei.clientHeight + 1) mei.style.height = "auto";
      // 名言の上（「今日は〜」の枠まで）と下（外の枠まで）のすきまを同じにする
      const q = $("mei"); q.style.position = "relative"; q.style.top = "";
      if (k.innerHTML && mei.offsetHeight && innerWidth > 768) {
        const ue = q.getBoundingClientRect().top - k.getBoundingClientRect().bottom, sita = w.getBoundingClientRect().bottom - 2 - q.getBoundingClientRect().bottom;
        q.style.top = Math.round((sita - ue) / 2) + "px";
      }
    };
    // 「今日は〜」を出すときは、1行の名言だけ（2行の名言ははみ出すため）
    if (k.innerHTML) { while (Q[qi].includes("<br>")) qi = (qi + 1) % Q.length; $("mei").innerHTML = Q[qi]; }
    fit(); setTimeout(fit, 50);   // 英語表示は、文字が置きかわったあとにもう一度合わせる
  }

  /* ---------- 腕試し：指の案内 → 3問 を4回。言葉は各レベルのお題から ---------- */
  const LV = [
    { id: "syokyu", yubi: "左右の人差し指だけで", tsukau: "人差し指だけ", q: [["ふゆ", "fu yu"], ["ぶんぐ", "bu n gu"], ["むむむ", "mu mu mu"]] },
    { id: "syokyu2", yubi: "左右の人差し指と中指で", tsukau: "人差し指と中指", q: [["ひげ", "hi ge"], ["でんき", "de n ki"], ["くち", "ku chi"]] },
    { id: "cyukyu1", yubi: "左右の人差し指と中指と薬指で", sub: "小指は「A」だけ使います", tsukau: "人差し指と中指と薬指", q: [["おに", "o ni"], ["さくら", "sa ku ra"], ["きもの", "ki mo no"]] },
    { id: "jyokyu1", yubi: "左右のすべての指で", tsukau: "すべての指", q: [["やさい", "ya sa i"], ["アプリ", "a pu ri"], ["メール", "me - ru"]] }
  ];
  // どのくらいのレベルか（「あなたの成長記録」と同じ区切り）
  const HYOKA = {
    speed: v => v < 2 ? "初心者" : v < 3 ? "やや慣れてる人" : v < 5 ? "普通レベル" : v < 7 ? "速い人" : "達人",
    acc: v => v < 80 ? "初心者" : v < 90 ? "やや慣れてる人" : v < 95 ? "普通レベル" : v < 98 ? "正確な人" : "達人"
  };
  const GOUKAKU = { speed: 1.3, acc: 85 };   // このレベルは「できた」とする目安（キー/秒、％）
  let ph = "hajime", lv = 0, qn = 0, m = null, typed = "", t0 = 0, st = [], hajimeta = 0, kekka = null;
  const acc = x => x.ok ? Math.round(x.ok / (x.ok + x.ng) * 100) : 0;
  const spd = x => x.ms ? Math.round(x.ok / x.ms * 10000) / 10 : 0;
  const dekita = x => spd(x) >= GOUKAKU.speed && acc(x) >= GOUKAKU.acc;

  function drawUde() {
    const kb = ph !== "kekka";
    $("kbU").hidden = !kb; $("udeSetu").hidden = ph !== "hajime";
    const box = $("ude"); box.className = kb ? "ue" : "";
    box.style.height = ph === "hajime" ? "calc(243px + var(--yo, 0px))" : "";   // 上の説明の1行があっても、キーボードの位置を変えない
    if (kb) {
      document.querySelectorAll("#keyboardBox .key.next").forEach(k => k.classList.remove("next"));
      applyLevelGuide(LV[lv].id);
    }
    if (ph === "hajime") {
      const u = load("neoUdemeshi", []).slice(-1)[0];
      const mae = u && NAME[u.level] ? `<p class="mae">前回の腕試し（${hi(u.date)}）：${NAME[u.level]}から　${Number(u.speed).toFixed(1)}キー/秒　正解率 ${Number(u.acc)}%</p>` : "";
      box.innerHTML = `<div class="naka"><p class="big">12問出題されます</p><p>手元を見ずに、指定された使う指でタイピングしてください</p>${mae}<button type="button" class="go" data-ude="hajimeru">スペースキーを押すと開始</button></div>`;
      return;
    }
    if (ph === "kekka") {
      const k = kekka;
      box.innerHTML = `<div class="kekka"><p>あなたは</p><div class="lvl">${NAME[k.level]}</div><p>${k.zenbu ? "全部できました。上級で速さをきたえましょう" : "から始めるのがオススメです"}</p>
        <div class="nm"><div>スピード<b>${k.speed.toFixed(1)}<small>キー/秒</small></b><em>${HYOKA.speed(k.speed)}</em></div><div>正解率<b>${k.acc}<small>%</small></b><em>${HYOKA.acc(k.acc)}</em></div></div>
        <table>${st.map((x, i) => { const koko = !k.zenbu && LV[i].id === k.level; return `<tr class="${koko ? "koko" : ""}"><th>${NAME[LV[i].id]}</th><td>${LV[i].tsukau}</td><td>${spd(x).toFixed(1)}キー/秒</td><td>${acc(x)}%</td><td>${dekita(x) ? "できた" : koko ? "ここから" : "これから"}</td></tr>`; }).join("")}</table>
        <button type="button" class="go" data-ude="renshu">${NAME[k.level]}を練習する</button><br><button type="button" class="mou" data-ude="hajimeru">もう一度、腕試しをする</button></div>`;
      return;
    }
    const no = lv * 3 + qn, ng = st.reduce((a, x) => a + x.ng, 0);
    const ue = `<div class="mtop"><b>${no + 1}問目 <small>/ 12問</small></b><span>${ph === "mondai" ? LV[lv].tsukau + "を使う" : ""}</span><em>まちがい ${ng}</em></div><div class="shinko">${Array.from({ length: 12 }, (_, i) => `<u class="${i < no ? "sumi" : i === no && ph === "mondai" ? "ima" : ""}"></u>`).join("")}</div>`;
    box.innerHTML = ue + (ph === "annai"
      ? `<div class="naka"><div class="anna">${LV[lv].yubi}<br>タイピングしてください</div><div class="sub">${LV[lv].sub || ""}</div><button type="button" class="go" data-ude="tsugi">スペースキーを押すと開始</button></div>`
      : `<div class="naka"><div class="hi">${LV[lv].q[qn][0]}</div><div class="ro"><s>${typed}</s>${m.display().replace(/\s+/g, "")}</div></div>`);
  }
  function hajimeru() { ph = "annai"; lv = qn = 0; st = LV.map(() => ({ ok: 0, ng: 0, ms: 0 })); hajimeta = performance.now(); kiroku("udemeshi_start"); drawUde(); }
  function mondai() { ph = "mondai"; m = new RomaMatcher(LV[lv].q[qn][1]); typed = ""; t0 = performance.now(); drawUde(); }
  function owari() {
    ph = "kekka";
    const i = st.findIndex(x => !dekita(x)), T = st.reduce((a, x) => ({ ok: a.ok + x.ok, ng: a.ng + x.ng, ms: a.ms + x.ms }), { ok: 0, ng: 0, ms: 0 });
    kekka = { date: new Date().toISOString(), level: LV[i < 0 ? 3 : i].id, zenbu: i < 0, speed: spd(T), acc: acc(T), lv: st.map(x => [spd(x), acc(x)]), ms: Math.round(performance.now() - hajimeta) };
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
    if (t === "s") { location.href = "/records"; return; }   // 成長記録は「あなたの成長記録」のページ（同じ5つのタブがついている）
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
    scrollTo(0, 0);
  }
  document.querySelector(".game-wrap").addEventListener("click", e => {
    const b = e.target.closest("[data-tab], [data-ude]");
    if (!b || b === waku) return;
    b.blur();
    const d = b.dataset;
    if (d.tab) { kiroku("tab_hiraku", { tab: { t: "top", u: "udemeshi", r: "renshu", s: "seichou", k: "kiji" }[d.tab] }); show(d.tab); }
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
