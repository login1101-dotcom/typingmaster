/* =========================
   スカウトタイピング（ゲームモードのためし版）
   ・1つの言葉ごとに制限時間。通りすぎる前に打つ
   ・3つ続けて打てると、肩書きが1つ上がる（スカウトの漫画が出る）
   ・通りすぎると肩書きが1つ下がり、♥が1つへる。♥が0で終わり
   ・1回ごとの記録は neoRecords にレベル別にためる（records.html で見る）
========================= */
(function () {
  // 肩書き：無職 → お局さま → … → 神（キャラも肩書きごとに進化する）
  const RANKS = [
    { t: "無職" },
    { t: "お局さま", say: "あなた、見込みあるわね。<br>今日からあなたが<br>お局よ！", sfx: "ギロッ", imp: "お局さま!!" },
    { t: "課長", say: "な、なにぃ！？<br>課長の席を用意します！", sfx: "ザワッ", imp: "課長!!" },
    { t: "部長", say: "ま、待ってくれ！<br>部長でどうだ！！", sfx: "ドドド", imp: "部長!!" },
    { t: "引き抜き", say: "取引先の者です！<br>うちに来てください！！", sfx: "グイッ", imp: "引き抜き!!!" },
    { t: "専務", say: "その腕を見込んで<br>専務に迎えたい！！", sfx: "ゴゴゴ", imp: "専務!!!" },
    { t: "社長", say: "こ、この指は…<br>社長になってくれ！！", sfx: "ゴゴゴ", imp: "社長!!!" },
    { t: "会長", say: "社長では足りん…<br>会長の椅子を！！", sfx: "ズズズ", imp: "会長!!!" },
    { t: "フィクサー", say: "表ではなく…<br>裏からこの国を<br>動かさないか？", sfx: "ニヤリ", imp: "フィクサー!!!" },
    { t: "政治家", say: "先生！ぜひ<br>出馬してください！！", sfx: "ワァァ", imp: "政治家!!!" },
    { t: "都知事", say: "都民があなたを<br>待っている…！<br>都知事に！！", sfx: "ワァァ", imp: "都知事!!!" },
    { t: "大臣", say: "国が動いた…！<br>大臣に任命する！！", sfx: "ズオォ", imp: "大臣!!!!" },
    { t: "総理", say: "総理……！<br>この国をたのむ！！", sfx: "ドォン", imp: "総理!!!!" },
    { t: "神", say: "か、神………！！！", sfx: "カッ", imp: "神!!!!!!" }
  ];
  const DOWN_SAY = ["ああっ…<br>話はなかったことに…", "…ちょっと<br>考えさせてください", "あれ…？<br>さっきの勢いは…？"];

  const LEVELS = [
    ["syokyu", "初級1 人差し指だけを使う"], ["syokyu2", "初級2 人差し指と中指を使う"],
    ["cyukyu1", "中級 人差し指と中指と薬指を使う（小指も少し）"], ["jyokyu1", "上級 すべての指を使う"],
    ["nihongo", "日本語 単語"], ["bunsho", "日本語 文章"], ["eitango", "英語 単語"], ["eibun", "英語 文章"],
    ["programming", "プログラミング"], ["kigou", "記号"]
  ];
  const NEED = 3;      // 何回続けて打てたら肩書きが上がるか
  const LIVES = 3;   // ライフの最大
  // ライフの数（1〜3）と、1語の時間の倍率（0.5〜2.0）は、遊ぶ人が決められる
  let maxLives = Math.min(3, Math.max(1, Number(localStorage.getItem("scoutGameLives")) || 3));
  // スピード＝「神」になるときに必要な速さ（かな文字/分）。レベルごとにおすすめがあり、自分で変えられる
  const SPEED_DEF = { syokyu: 50, syokyu2: 50, cyukyu1: 50, jyokyu1: 50, programming: 50, eitango: 50, eibun: 50, nihongo: 50, bunsho: 50, kigou: 50 };
  let cpm = 90;
  // ゲーム全体の時間（秒）。0 = なし（神になるか♥がなくなるまで）
  const savedTime = localStorage.getItem("scoutGameTime");   // 最初は1分
  let gameSec = savedTime !== null && [0, 10, 20, 30, 60, 120].includes(Number(savedTime)) ? Number(savedTime) : 60;
  let clock = null;
  function loadSpeed() { cpm = Math.min(300, Math.max(30, Number(localStorage.getItem("neoSpeed_" + level)) || SPEED_DEF[level])); }

  // ページを移っても、前に選んでいたレベル（＝タブ）を覚えておく
  let level = new URLSearchParams(location.search).get("level") || localStorage.getItem("neoLastLevel") || "syokyu";
  if (!LEVELS.some(l => l[0] === level)) level = "syokyu";

  let words = [], order = [], wi = 0;
  // まちがえやすい組み合わせの練習（成長記録の「この組み合わせで練習する」から ?practice=Y,U で来る）
  let practice = (new URLSearchParams(location.search).get("practice") || "").split(",").map(x => x.trim()).filter(Boolean).slice(0, 2);
  if (!practice.length) practice = null;
  let state = "idle"; // idle / play / show / end
  let rank = 0, best = 0, streak = 0, lives = maxLives, cleared = 0;
  let shareText = "";
  let matcher = null, prev = null, typed = "";
  let limitMs = 0, startAt = 0, raf = 0;
  // 結果画面の分析用
  let gameStart = 0, mangaMs = 0, godMs = 0;
  let okKeys = 0, missKeys = 0, missMap = {}, hitMap = {}, typeMs = 0, wordRun = 0, maxWordRun = 0, maxCombo = 0, timeouts = 0;
  /* キーごとのくわしい数（成長記録の「キーボードで確認」「数値データで確認」で使う）
     req＝そのキーを打つ番が来た回数、first＝1回で打てた、after＝まちがえてから打てた、timeout＝その番のまま時間切れ、
     wrong＝その番のときにまちがえて押したキーの内訳 */
  let keyStats = {}, pendKey = null, pendMiss = 0;
  // ずれ表用。1回の遊びで、単語ごとに打った順を残す（h ひらがな、r ローマ字、k 押した順）
  let flow = [], curWord = null;
  function flowBegin(w) { curWord = { h: w.hira, r: w.roma, k: "" }; }
  function flowKey(k) { if (curWord) curWord.k += k; }
  function flowEnd() {
    if (curWord && curWord.k) flow.push({ h: curWord.h, r: curWord.r, k: curWord.k });
    curWord = null;
  }
  const ks = k => keyStats[k] || (keyStats[k] = { req: 0, first: 0, after: 0, timeout: 0, wrong: {} });

  const $ = id => document.getElementById(id);

  /* ---------- 音（ファイルを使わず、その場で作る） ---------- */
  // 音声・漫画のON/OFF（ブラウザに覚えておく）
  let soundOn = localStorage.getItem("scoutGameSound") === "1";   // 最初はOFF
  let mangaOn = localStorage.getItem("scoutGameManga") === "1";   // 最初はOFF
  let guideOn = localStorage.getItem("scoutGameGuide") !== "0";   // 次に押すキーの赤い枠（最初はON）
  let bgOn = localStorage.getItem("scoutGameBg") !== "0";         // 指ごとのキーの色（最初はON）
  let ac = null;
  function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return ac; }
  function tone(freq, dur, type, vol, slide) {
    if (!soundOn) return;
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type || "square"; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  }
  function noise(dur, vol, hp) {
    if (!soundOn) return;
    const a = audio(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = "highpass"; f.frequency.value = hp || 1500; g.gain.value = vol || 0.2;
    s.buffer = buf; s.connect(f).connect(g).connect(a.destination); s.start();
  }
  // 続けて正しく打つほど、ドレミファソラシド…と音が上がっていく（まちがえると「ド」にもどる）
  const SCALE = [0, 2, 4, 5, 7, 9, 11];
  let combo = 0;   // 続けて正しく打った数（記録の「最大コンボ」に使う）
  let pitch = 0;   // 音の高さ。漫画が出たら最初にもどす（コンボの数はもどさない）
  function noteFreq(n) {
    n = Math.min(n, 20);                                   // 3オクターブくらいで止める
    const semi = Math.floor(n / 7) * 12 + SCALE[n % 7];
    return 392 * Math.pow(2, semi / 12);                   // 低いソから始める
  }
  const SND = {
    key: () => { tone(noteFreq(pitch), 0.09, "triangle", 0.09); combo++; pitch++; },
    // 言葉を打ち終えたら「ピロリン↑」（今の高さから、さらに上がる）
    clear: () => { const b = pitch; [0, 2, 4].forEach((d, i) => setTimeout(() => tone(noteFreq(b + d) * 2, 0.1, "square", 0.05), i * 55)); },
    resetCombo: () => { combo = 0; pitch = 0; },
    resetPitch: () => { pitch = 0; },
    miss: () => tone(140, 0.12, "square", 0.08),
    up: (r) => { tone(70, 0.5, "sine", 0.5, 40); noise(0.35, 0.3, 300);
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f * (1 + r * 0.04), 0.18, "square", 0.08), 120 + i * 70)); },
    down: () => { tone(400, 0.5, "sawtooth", 0.08, 90); },
    end: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.25, "triangle", 0.12), i * 180))
  };

  /* ---------- スカウトマンの絵（その場でかく） ---------- */
  // キャラの見た目：肩書きごとに進化する
  const LOOK = [
    {}, // 無職（使わない）
    { woman: true, suit: "#be185d", glasses: true },                       // お局さま
    { suit: "#1f2937", tie: "#dc2626" },                                   // 課長
    { suit: "#1f2937", tie: "#2563eb", glasses: true },                    // 部長
    { suit: "#334155", tie: "#16a34a", bag: true },                        // 引き抜き
    { suit: "#111827", tie: "#7c3aed", hair: "#6b7280" },                  // 専務
    { suit: "#111827", tie: "#ca8a04", hair: "#9ca3af" },                  // 社長
    { suit: "#3f3f46", tie: "#ca8a04", hair: "#e5e7eb", bald: true },      // 会長
    { suit: "#000", tie: "#000", shirt: "#374151", shades: true },        // フィクサー
    { suit: "#1e3a8a", tie: "#dc2626", badge: true },                      // 政治家
    { suit: "#1e3a8a", tie: "#dc2626", badge: true, sash: "都知事" },      // 都知事
    { suit: "#111827", tie: "#7c3aed", badge: true, sash: "大臣", hair: "#6b7280" },  // 大臣
    { suit: "#111827", tie: "#ca8a04", badge: true, sash: "総理", hair: "#9ca3af" },  // 総理
    { god: true }                                                          // 神
  ];
  function chara(r, down) {
    const L = LOOK[r] || LOOK[2];
    const k = Math.min(r, RANKS.length - 1) / (RANKS.length - 1);   // 上の肩書きほど、おどろきが大きい
    const eye = down ? 4 : 7 + k * 9;
    const mouth = down ? `<path d="M88 150 q22 -14 44 0" stroke="#111" stroke-width="5" fill="none"/>`
                       : `<ellipse cx="110" cy="152" rx="${12 + k * 10}" ry="${10 + k * 14}" fill="${L.woman ? "#e11d48" : "#7f1d1d"}" stroke="#111" stroke-width="4"/>`;
    let sweat = "";
    const n = down ? 1 : 1 + Math.round(k * 4);
    for (let i = 0; i < n; i++) {
      const x = i % 2 ? 168 + i * 4 : 44 - i * 4, y = 70 + i * 14;
      sweat += `<path d="M${x} ${y} q8 14 0 20 q-8 -6 0 -20z" fill="#93c5fd" stroke="#111" stroke-width="2"/>`;
    }
    const hairC = L.hair || "#111";
    let back = "", hair, body, extra = "";
    if (L.god) {
      back = `<ellipse cx="110" cy="30" rx="58" ry="14" fill="none" stroke="#facc15" stroke-width="9"/>`;
      body = `<path d="M14 260 q10 -74 96 -80 q86 6 96 80z" fill="#fff" stroke="#111" stroke-width="5"/>`;
      hair = `<path d="M44 100 q4 -66 66 -64 q62 -2 66 64 q-10 -40 -66 -40 q-56 0 -66 40z" fill="#f8fafc" stroke="#111" stroke-width="3"/>`;
      extra = `<path d="M58 140 q0 70 52 90 q52 -20 52 -90 q-20 30 -52 30 q-32 0 -52 -30z" fill="#f8fafc" stroke="#111" stroke-width="3"/>`;
    } else {
      body = `<path d="M20 260 q10 -70 90 -76 q80 6 90 76z" fill="${L.suit}" stroke="#111" stroke-width="5"/>
      <path d="M92 186 l18 40 l18 -40z" fill="${L.shirt || "#fff"}" stroke="#111" stroke-width="3"/>` +
        (L.woman ? `<circle cx="110" cy="198" r="6" fill="#facc15" stroke="#111" stroke-width="2"/>` : `<path d="M104 196 l6 40 l6 -40z" fill="${L.tie}" stroke="#111" stroke-width="2"/>`);
      if (L.woman) {
        back = `<circle cx="110" cy="34" r="26" fill="#111"/><path d="M36 120 q-10 60 20 90 l20 -10 q-20 -40 -10 -80z M184 120 q10 60 -20 90 l-20 -10 q20 -40 10 -80z" fill="#111"/>`;
        hair = `<path d="M42 110 q0 -74 68 -74 q68 0 68 74 q-14 -46 -68 -48 q-54 2 -68 48z" fill="#111"/>`;
      } else if (L.bald) {
        hair = `<path d="M46 120 q-4 -30 14 -44 l6 30z M174 120 q4 -30 -14 -44 l-6 30z" fill="${hairC}" stroke="#111" stroke-width="2"/>`;
      } else {
        hair = `<path d="M44 96 q6 -62 70 -60 q56 2 64 56 q-30 -30 -70 -26 q-40 2 -64 30z" fill="${hairC}" stroke="#111" stroke-width="${hairC === "#111" ? 0 : 3}"/>`;
      }
      if (L.badge) extra += `<circle cx="62" cy="214" r="7" fill="#facc15" stroke="#111" stroke-width="2"/>`;
      if (L.sash) extra += `<path d="M48 196 l130 58 l-8 16 l-130 -58z" fill="#fff" stroke="#111" stroke-width="3"/><text x="112" y="232" font-size="18" font-weight="900" text-anchor="middle" transform="rotate(24 112 232)" fill="#111">${L.sash}</text>`;
      if (L.bag) extra += `<rect x="150" y="214" width="56" height="40" rx="4" fill="#78350f" stroke="#111" stroke-width="4"/><path d="M166 214 v-10 h24 v10" fill="none" stroke="#111" stroke-width="4"/>`;
    }
    let eyes = `<circle cx="84" cy="112" r="${eye}" fill="#fff" stroke="#111" stroke-width="4"/>
      <circle cx="136" cy="112" r="${eye}" fill="#fff" stroke="#111" stroke-width="4"/>
      <circle cx="84" cy="112" r="${Math.max(2, eye / 3)}" fill="#111"/>
      <circle cx="136" cy="112" r="${Math.max(2, eye / 3)}" fill="#111"/>`;
    if (L.glasses) eyes += `<circle cx="84" cy="112" r="20" fill="none" stroke="#111" stroke-width="4"/><circle cx="136" cy="112" r="20" fill="none" stroke="#111" stroke-width="4"/><path d="M104 112 h12" stroke="#111" stroke-width="4"/>`;
    if (L.shades) eyes = `<rect x="60" y="100" width="44" height="24" rx="8" fill="#111"/><rect x="116" y="100" width="44" height="24" rx="8" fill="#111"/><path d="M104 108 h12" stroke="#111" stroke-width="4"/>`;
    return `<svg viewBox="0 0 220 260" xmlns="http://www.w3.org/2000/svg">
      ${back}${body}
      <ellipse cx="110" cy="112" rx="66" ry="74" fill="#fde7c8" stroke="#111" stroke-width="5"/>
      ${hair}${eyes}
      <path d="M66 ${88 - k * 8} l30 ${down ? 8 : -6}" stroke="#111" stroke-width="5"/>
      <path d="M154 ${88 - k * 8} l-30 ${down ? 8 : -6}" stroke="#111" stroke-width="5"/>
      ${mouth}${sweat}${extra}
    </svg>`;
  }

  /* ---------- 画面 ---------- */
  function renderStatus() {
    if ($("titleNow")) $("titleNow").textContent = RANKS[rank].t;
    renderClock();
    // 赤＝残り、白抜き＝なくした、灰色＝使わない（設定でへらした分）
    $("lives").innerHTML = [0, 1, 2].map(i =>
      `<span data-i="${i}" class="${i >= maxLives ? "gray" : i >= lives ? "lost" : ""}">${i >= maxLives || i < lives ? "♥" : "♡"}</span>`).join("");
    $("lives").classList.toggle("locked", !(state === "idle" || state === "end"));
  }

  function renderWord() {
    const rest = matcher.display().replace(/\s+/g, "");
    $("roma").innerHTML = `<span class="done">${typed.replace(/ /g, "\u2423")}</span><span class="rest">${rest}</span>`;
    // 次に押すキー：枠に色（押したキーの黄色は今まで通り keyboard.js が光らせる）
    document.querySelectorAll("#keyboardBox .key.next").forEach(k => k.classList.remove("next"));
    const nk = matcher.isDone() ? "" : matcher.nextKey();
    if (nk && guideOn) document.querySelectorAll(`#keyboardBox .key[data-key="${cap(nk)}"]`).forEach(k => k.classList.add("next"));
  }

  function nextWord() {
    if (wi >= order.length) { order = shuffle(words.map((_, i) => i)); wi = 0; }
    const w = words[order[wi++]];
    prev = matcher; matcher = new RomaMatcher(w.roma); typed = "";
    flowBegin(w);
    $("hira").textContent = w.hira;
    const el = $("word"); el.className = "word"; void el.offsetWidth; el.className = "word enter";
    renderWord();
    // 1つの言葉の時間：ローマ字の長さに合わせる。上の肩書きほど少しきびしく
    const len = w.roma.replace(/\s+/g, "").length;
    // 神のときは選んだスピードちょうど、無職のときはその6割。1かな＝2キーとして計算。
    // 読む時間は1.2秒。50文字/分より速い設定では、速さに合わせて短くする（一番短くて0.5秒）
    const keysPerSec = cpm * 2 / 60 * (0.6 + 0.4 * rank / (RANKS.length - 1));
    const readSec = Math.max(0.5, 1.2 * Math.min(1, 50 / cpm));
    limitMs = (readSec + len / keysPerSec) * 1000;
    startAt = performance.now();
    cancelAnimationFrame(raf); tick();
  }

  function tick() {
    if (state !== "play") return;
    const left = 1 - (performance.now() - startAt) / limitMs;
    const bar = $("bar");
    bar.style.transform = `scaleX(${Math.max(0, left)})`;
    bar.classList.toggle("hurry", left < 0.3);
    if (left <= 0) return passBy();
    raf = requestAnimationFrame(tick);
  }

  // 最後まで打てなかった言葉も、打った分のキーは数えるので、かかった時間も足す（足さないと、実際より速く出てしまう）
  function tochuTime() { if (state === "play" && matcher && !matcher.isDone()) typeMs += performance.now() - startAt; }

  function passBy() {
    flowEnd();
    tochuTime();
    state = "show";
    $("word").className = "word pass";
    timeouts++; wordRun = 0;
    if (pendKey) ks(pendKey).timeout++;
    else if (matcher && !matcher.isDone() && matcher.nextKey()) { const st = ks(cap(matcher.nextKey())); st.req++; st.timeout++; }
    pendKey = null; pendMiss = 0;
    SND.miss(); SND.resetCombo();
    streak = 0; lives--;
    const wasRank = rank;
    if (rank > 0) rank--;
    renderStatus();
    if (lives <= 0) return setTimeout(endGame, 500);
    if (wasRank > 0) showManga(rank, true, () => { state = "play"; nextWord(); });
    else setTimeout(() => { state = "play"; nextWord(); }, 500);
  }

  function wordClear() {
    flowEnd();
    cleared++; streak++;
    typeMs += performance.now() - startAt;
    wordRun++; maxWordRun = Math.max(maxWordRun, wordRun);
    $("word").className = "word clear";
    SND.clear();
    if (streak >= NEED && rank < RANKS.length - 1) {
      streak = 0; rank++; best = Math.max(best, rank);
      renderStatus();
      state = "show";
      if (rank === RANKS.length - 1) {
        godMs = performance.now() - gameStart - mangaMs;   // 漫画を見ている時間はのぞく
        showManga(rank, false, () => endGame(true));
      } else showManga(rank, false, () => { state = "play"; nextWord(); });
    } else {
      setTimeout(() => { if (state === "play") nextWord(); }, 180);
    }
  }

  /* ---------- 上の2つの広告枠（Amazon）が漫画になっていく。下の忍者AdMaxには規約で重ねられない ----------
     肩書きが上がる：右上→左上 の順に1枚ずつ漫画に（2枚うまったら、また右上から次の漫画に描きかわる）
     肩書きが下がる：いちばん最近の漫画が「失敗の漫画」に。もう一度下がると、それが広告にもどる */
  const MANGA_IMG = [1, 2, 3, 6, 7, 8, 10, 11, 13];   // img/manga/r番号.jpg がある肩書き
  MANGA_IMG.forEach(r => { const im = new Image(); im.src = `/img/manga/r${r}.jpg`; });   // 先に読みこんでおく
  const SLOT_ORDER = ["slotRT", "slotLT"];
  let slotStack = [];   // 漫画になっている枠（古い順）。{ i, fail }
  function slotEl(i) { return document.getElementById(SLOT_ORDER[i]); }
  function slotsVisible() { const e = slotEl(0); return !!(e && e.offsetWidth > 150); }
  function drawSlot(i, r, down) {
    const box = slotEl(i); if (!box) return;
    let p = box.querySelector(".mpanel");
    if (!p) { p = document.createElement("div"); p.className = "mpanel"; box.appendChild(p); }
    if (r === null) { p.style.display = "none"; p.innerHTML = ""; return; }
    if (MANGA_IMG.includes(r)) {   // 描いてもらった漫画の絵がある肩書きは、その絵を出す（失敗のときは白黒にして「〇〇に…」）
      p.className = "mpanel pic" + (down ? " down" : "");
      p.innerHTML = `<img src="/img/manga/r${r}.jpg" alt="${RANKS[r].t}">` + (down ? `<div class="failtag"><b>ガクッ</b>${RANKS[r].t}に…</div>` : "");
      p.style.display = "block"; return;
    }
    const say = down ? DOWN_SAY[Math.floor(Math.random() * DOWN_SAY.length)] : RANKS[r].say;
    p.className = "mpanel" + (down ? " down" : "");
    p.innerHTML = `<div class="koma"><div class="lines"></div><div class="chara">${chara(r, down)}</div><div class="bubble">${say}</div><div class="sfx">${down ? "ガクッ" : RANKS[r].sfx}</div><div class="impact">${down ? RANKS[r].t + "に…" : RANKS[r].imp}</div></div>`;
    p.style.display = "block";
    const z = box.clientWidth / 770, koma = p.firstChild;
    koma.style.zoom = z; koma.style.height = (box.clientHeight / z) + "px";
    p.classList.toggle("short", box.clientHeight / z < 650);   // 低い枠（下の2つ）は、文字とキャラを少し小さく
  }
  function resetSlots() { slotStack = []; SLOT_ORDER.forEach((_, i) => drawSlot(i, null)); }
  function slotUp(r) {
    const top = slotStack[slotStack.length - 1];
    let i;
    if (top && top.fail) { i = top.i; slotStack.pop(); }                 // 失敗の漫画を、上がった漫画で描きなおす
    else i = top ? (top.i + 1) % SLOT_ORDER.length : 0;                                    // 次の場所（最初は右上）
    slotStack = slotStack.filter(s => s.i !== i); slotStack.push({ i, fail: false });
    drawSlot(i, r, false);
  }
  function slotDown(r) {
    const top = slotStack[slotStack.length - 1]; if (!top) return;
    if (!top.fail) { top.fail = true; drawSlot(top.i, r, true); }        // いちばん最近の漫画 → 失敗の漫画
    else { slotStack.pop(); drawSlot(top.i, null); }                     // 失敗の漫画 → 広告にもどる
  }

  function showManga(r, down, done) {
    down ? SND.down() : SND.up(r);
    SND.resetPitch();
    const ms = 500;   // 止まる時間は、いつも0.5秒
    mangaMs += ms;
    if (mangaOn) {
      if (slotsVisible()) down ? slotDown(r) : slotUp(r);
      else {   // 横はばがせまく広告枠が見えない画面：今まで通り真ん中に出す
        const m = $("manga");
        m.className = "manga show" + (down ? " down" : "");
        $("chara").innerHTML = chara(r, down);
        $("bubble").innerHTML = down ? DOWN_SAY[Math.floor(Math.random() * DOWN_SAY.length)] : RANKS[r].say;
        $("sfx").textContent = down ? "ガクッ" : RANKS[r].sfx;
        $("impact").textContent = down ? `${RANKS[r].t}に…` : RANKS[r].imp;
        setTimeout(() => { m.className = "manga"; }, ms);
      }
    }
    setTimeout(done, ms);
  }


  /* ---------- 1回ごとの記録を、レベル別にためていく（「あなたの成長記録」で見る） ---------- */
  function saveRecord(clear) {
    flowEnd();   // 打ちかけの単語も、打ったところまで残す
    if (okKeys + missKeys === 0) return;               // 1キーも打っていない回は残さない
    const all = JSON.parse(localStorage.getItem("neoRecords") || "{}");
    if (!all[level]) all[level] = [];
    const sec = typeMs / 1000;
    if (pendKey) { ks(pendKey).req--; pendKey = null; }   // 打っている途中でゲームが終わったキーは数えない
    const keys = {};
    Object.entries(keyStats).forEach(([k, v]) => { if (v.req > 0 || Object.keys(v.wrong).length) keys[k] = v; });
    all[level].push({
      date: new Date().toISOString(),
      best: RANKS[best].t,
      clear: !!clear,
      godMs: clear ? Math.round(godMs) : null,
      words: cleared,
      speed: sec > 0 ? Math.round(okKeys / sec * 10) / 10 : 0,
      sp: 2,   // 2＝時間切れの言葉の時間も入れた、正しい速さ（これがない古い記録は、時間切れがあると速く出ている）
      acc: Math.round(okKeys / (okKeys + missKeys) * 100),
      timeouts: timeouts,
      lives: maxLives,
      cpm: cpm,
      time: gameSec,
      ms: Math.round(performance.now() - gameStart),   // 始めてから終わるまでの時間（漫画の時間も入る）。トップの「練習時間」に使う
      miss: missMap,
      keys: keys,
      practice: practice ? practice.join(",") : undefined,
      flow: flow.length ? flow : undefined
    });
    try { localStorage.setItem("neoLastPlayed", JSON.stringify({ lv: level, t: Date.now() })); } catch (e) {}   // 成長記録を開いたとき、最後に遊んだレベルを出すため
    try { localStorage.setItem("neoRecords", JSON.stringify(all)); flow = []; } catch (e) { /* いっぱいのときは保存しない（ゲームは止めない） */ }
  }

  function fmtTime(ms) {
    const t = Math.round(ms / 100) / 10, m = Math.floor(t / 60), sec = (t - m * 60).toFixed(1);
    return m > 0 ? `${m}分${sec}秒` : `${sec}秒`;
  }

  // 途中でページを離れたときも、それまでの分を1回として記録する
  window.addEventListener("pagehide", () => {
    if (state === "play" || state === "show") { tochuTime(); state = "end"; saveRecord(false); }
  });

  function elapsedMs() { return performance.now() - gameStart - mangaMs; }   // 漫画を見ている時間はのぞく
  function renderClock() {
    const el = $("timeLeft"); if (!el) return;
    if (!gameSec || state === "idle" || state === "end") { el.textContent = ""; el.style.display = "none"; return; }
    el.style.display = "";
    const left = state === "idle" || state === "end" ? gameSec * 1000 : Math.max(0, gameSec * 1000 - elapsedMs());
    const s = Math.ceil(left / 1000);
    el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    el.classList.toggle("hurry", state !== "idle" && state !== "end" && s <= 10);
  }
  function checkClock() {
    if (!gameSec || state === "idle" || state === "end") return;
    renderClock();
    if (state === "play" && elapsedMs() >= gameSec * 1000) { cancelAnimationFrame(raf); endGame("time"); }
  }

  // 遊んだ数をGoogleアナリティクスに記録する（game_start＝始めた、game_owari＝最後まで遊んだ、post_oshita＝「𝕏 でポスト」を押した）
  function kiroku(name, data) { try { if (typeof gtag === "function") gtag("event", name, data); } catch (e) {} }

  function endGame(clear) {
    if (state === "end") return;
    tochuTime();
    state = "end";
    kiroku("game_owari", { level: level, katagaki: clear === true ? "神" : RANKS[best].t, owarikata: clear === true ? "kami" : clear === "time" ? "jikan" : "life", byou: Math.round((performance.now() - gameStart) / 1000) });
    clearInterval(clock);
    $("speedSel").disabled = false; $("timeSel").disabled = false; renderStatus();
    cancelAnimationFrame(raf);
    document.querySelectorAll("#keyboardBox .key.next").forEach(k => k.classList.remove("next"));
    saveRecord(clear === true);
    const keyName = "scoutGameBest_" + level;
    const old = Number(localStorage.getItem(keyName) || 0);
    if (best > old) localStorage.setItem(keyName, best);
    if (clear === true) {
      // 神になった：クリア。神までの時間を出す
      [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.35, "triangle", 0.12), i * 120));
      const tKey = "scoutGameGodTime_" + level + "_" + cpm;   // 最速タイムは、同じスピードどうしでくらべる
      const oldT = Number(localStorage.getItem(tKey) || 0);
      $("resultPre").textContent = `あなたは ${cpm}文字/分 で`;
      $("resultTitle").textContent = "「神」";
      $("resultMade").textContent = "";
      $("resultSub").innerHTML = `神まで <b style="font-size:20px;color:#111">${fmtTime(godMs)}</b>`;
      if (!oldT || godMs < oldT) {
        localStorage.setItem(tKey, Math.round(godMs));
        $("resultSub").innerHTML += oldT ? `　<b>最速タイム更新！</b>（前回の最速：${fmtTime(oldT)}）` : "　<b>はじめてのクリア！</b>";
      } else $("resultSub").innerHTML += `　最速タイム：${fmtTime(oldT)}`;
    } else {
      SND.end();
      $("resultPre").textContent = clear === "time" ? `あなたは ${cpm}文字/分・${gameSec < 60 ? gameSec + "秒" : gameSec / 60 + "分"} で` : `あなたは ${cpm}文字/分 で`;
      $("resultTitle").textContent = `「${RANKS[best].t}」`;
      $("resultMade").textContent = "まで行きました";
      $("resultSub").innerHTML = `（打てた言葉：${cleared}こ）`;
      if (best > old) $("resultSub").innerHTML += "　<b>自己ベスト更新！</b>";
      else if (old > 0) $("resultSub").innerHTML += `　自己ベスト：「${RANKS[old].t}」`;
    }
    // Xにポストする文（ボタンを押すとXの投稿画面が開く。投稿するかは本人が決める）
    const lvLabel = (LEVELS.find(l => l[0] === level) || ["", ""])[1];
    const lvName = TANGO.includes(level) ? lvLabel : lvLabel.split(" ")[0];
    shareText = clear === true
      ? `タイピングマスターNEO（${lvName}）で、${cpm}文字/分で「神」になりました！神まで ${fmtTime(godMs)}`
      : `タイピングマスターNEO（${lvName}）で、${cpm}文字/分で「${RANKS[best].t}」まで行きました！`;
    $("endPanel").style.display = "flex";
    showAnalysis();
  }

  /* ---------- 結果の分析（数字4つ、下のキーボードにまちがえたキーを色分け） ---------- */
  function clearMissColors() {
    document.querySelectorAll("#keyboardBox .key").forEach(k => { k.classList.remove("m1", "m2", "m3"); const c = k.querySelector(".mc"); if (c) c.remove(); });
    $("missLegend").style.display = "none";
  }
  function showAnalysis() {
    clearPressed(false);
    const sec = typeMs / 1000;
    const speed = sec > 0 ? (okKeys / sec).toFixed(1) : "0.0";
    const acc = okKeys + missKeys > 0 ? Math.round(okKeys / (okKeys + missKeys) * 100) : 0;
    const weak = Object.entries(missMap).sort((a, b) => b[1] - a[1]);
    const tile = (label, val, unit) => `<div class="tile"><div class="tl">${label}</div><div class="tv">${val}<small>${unit}</small></div></div>`;
    $("endTiles").innerHTML = tile("速さ", speed, " キー/秒") + tile("正確さ", acc, " %") + tile("最大連続", maxWordRun, " 語") + tile("時間切れ", timeouts, " 回");
    let advice;
    if (cleared === 0) advice = "まずは1つ、ゆっくりでいいので最後まで打ってみよう。";
    else if (weak.length && weak[0][1] >= 5 && weak[0][1] >= missKeys * 0.4) advice = `「${weak[0][0]}」だけ、まちがいが多いです（${weak[0][1]}回）。このキーの指を確かめよう。`;
    else if (acc < 90 && weak.length) advice = `「${weak[0][0]}」でよくまちがえています。速さより、まず正確に。`;
    else if (timeouts >= missKeys) advice = "正確に打てています。あとは少しずつ速く。";
    else advice = "いい調子。連続を切らさないのが、肩書きアップのコツ。";
    $("advice").innerHTML = `<a href="/records?level=${level}" style="color:#2563eb">あなたの成長記録</a> で詳細なデータが見れます`;

    clearMissColors();
    applyBg();
    weak.forEach(([k, n]) => {
      document.querySelectorAll(`#keyboardBox .key[data-key="${k}"]`).forEach(el => {
        el.classList.add(n >= 3 ? "m3" : n === 2 ? "m2" : "m1");
        const c = document.createElement("span"); c.className = "mc"; c.textContent = n + "/" + (hitMap[k] || n); el.appendChild(c);
      });
    });
    Object.entries(hitMap).forEach(([k, n]) => {   // まちがえなかったキーも「0/打った回数」を出す（色はつけない）
      if (missMap[k]) return;
      document.querySelectorAll(`#keyboardBox .key[data-key="${k}"]`).forEach(el => {
        const c = document.createElement("span"); c.className = "mc"; c.textContent = "0/" + n; el.appendChild(c);
      });
    });
    $("missLegend").innerHTML = weak.length
      ? `数字＝まちがえた回数 / 打った回数　色＝まちがえた回数：<span><i style="background:#fed7aa"></i>1回</span><span><i style="background:#fb923c"></i>2回</span><span><i style="background:#dc2626"></i>3回以上</span>`
      : "数字＝まちがえた回数 / 打った回数　まちがえたキーはありません！";
    $("missLegend").style.display = "flex";
  }

  function startGame() {
    SND.resetCombo(); rank = 0; best = 0; streak = 0; lives = maxLives; cleared = 0; prev = null; matcher = null; $("speedSel").disabled = true; $("timeSel").disabled = true;
    order = shuffle(words.map((_, i) => i)); wi = 0;
    gameStart = performance.now(); mangaMs = 0; godMs = 0;
    kiroku("game_start", { level: level });
    okKeys = 0; missKeys = 0; missMap = {}; hitMap = {}; typeMs = 0; wordRun = 0; maxWordRun = 0; maxCombo = 0; timeouts = 0;
    keyStats = {}; pendKey = null; pendMiss = 0; flow = []; curWord = null;
    $("startPanel").style.display = "none"; $("endPanel").style.display = "none";
    resetSlots();
    showSettings(false);
    grp = grpOf(level); renderLevels();   // 終わったあとは、遊んだ練習のあるタブにもどる
    clearMissColors();
    state = "play";
    applyBg();
    renderStatus();
    clearInterval(clock); clock = setInterval(checkClock, 200);
    nextWord();
  }

  // タブの切りかえ（top.js）から使う
  window.neoToStart = () => backToStart();
  window.neoApplyBg = () => applyBg();
  window.neoSetLevel = async lv => {
    backToStart(); showSettings(false);
    level = lv; grp = grpOf(lv); practice = null; history.replaceState(null, "", "?level=" + lv);
    loadSpeed(); renderSpeed(); renderLevels(); applyBg(); await loadWords();
  };
  window.neoPlaying = () => state !== "idle" && state !== "end";   // ゲーム中か（「重要性」の文を開くときに使う）

  /* ---------- キー入力 ---------- */
  document.addEventListener("keydown", e => {
    if (window.neoTab && window.neoTab() !== "r") return;   // 練習のタブを開いているときだけ反応する（top.js）
    if (e.code === "Space") e.preventDefault();
    if ((state === "idle" || state === "end") && e.code === "Space") { if (!words.length) return; audio(); startGame(); return; }   // 言葉を読みこむ前は始めない
    if (state !== "play" || !matcher || e.key.length !== 1) return;
    const key = e.key.toLowerCase();
    if (RomaMatcher.isExtraN(prev, matcher, key)) { prev = null; return; }
    prev = null;
    flowKey(key);
    const target = matcher.nextKey();
    const tk = target ? cap(target) : null;
    if (tk && pendKey !== tk) { if (pendKey) ks(pendKey).req--; pendKey = tk; ks(tk).req++; }   // このキーの番が来た
    if (matcher.press(key)) {
      const pk = cap(key);
      if (pendKey) { if (pk !== pendKey) { ks(pendKey).req--; ks(pk).req++; } const st = ks(pk); if (pendMiss) st.after++; else st.first++; }   // 別の打ち方（hu など）で進んだときは、押したキーの番として数える
      pendKey = null; pendMiss = 0;
      typed += key; okKeys++; hitMap[cap(key)] = (hitMap[cap(key)] || 0) + 1; SND.key(); maxCombo = Math.max(maxCombo, combo);
      if (matcher.isDone()) { cancelAnimationFrame(raf); wordClear(); }
      else renderWord();
    } else {
      if (pendKey) { const w = ks(pendKey).wrong, pk = cap(key); w[pk] = (w[pk] || 0) + 1; pendMiss++; }
      streak = 0; wordRun = 0; missKeys++; if (target) { missMap[cap(target)] = (missMap[cap(target)] || 0) + 1; hitMap[cap(target)] = (hitMap[cap(target)] || 0) + 1; }
      SND.miss(); SND.resetCombo();
      const s = $("stage"); s.classList.remove("miss"); void s.offsetWidth; s.classList.add("miss");
    }
  });

  /* ---------- 光ったまま残ったキーを消す（スクショなどで Cmd を押したあと、黄色が残らないように） ---------- */
  function clearPressed(onlyMods) {
    document.querySelectorAll("#keyboardBox .key.pressed").forEach(k => {
      if (onlyMods && !["Cmd", "Ctrl", "Opt", "Shift", "Caps"].includes(k.dataset.key)) return;
      k.classList.remove("pressed"); k.style.removeProperty("background-color");
    });
  }
  window.addEventListener("blur", () => clearPressed(false));
  document.addEventListener("keydown", () => setTimeout(() => clearPressed(true), 0));

  /* ---------- 準備 ---------- */
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // Shiftで打つ記号は、キーボードのもとのキーで数える・光らせる（！→1、？→/ など）
  const SHIFT_BASE = { "!": "1", "\"": "2", "#": "3", "$": "4", "%": "5", "&": "6", "'": "7", "(": "8", ")": "9", "=": "-", "?": "/", "<": ",", ">": ".", "+": ";", "*": ":" };
  const cap = k => { if (k === " ") return "Space"; const u = String(k).toUpperCase(); return SHIFT_BASE[u] || u; };

  async function loadWords() {
    try {
      const res = await fetch(`${level}.txt`);
      const text = await res.text();
      words = text.trim().split("\n").map(l => { const i = l.indexOf(","); const h = i < 0 ? l : l.slice(0, i), r = i < 0 ? "" : l.slice(i + 1);   // ローマ字に「,」（、）が入っていてもよいように、最初の「,」で分ける
        return { hira: (h || "").trim(), roma: (r || "").trim() }; }).filter(w => w.hira && w.roma);
    } catch (e) { words = [{ hira: "ふゆ", roma: "fu yu" }]; }
    practiceWords = 0;
    if (practice) {   // その組み合わせのキーが入っている言葉だけにする（両方入っている言葉が少なければ、どちらかが入っている言葉）
      const chars = w => [...w.roma.replace(/\s+/g, "").replace(/_/g, " ")].map(c => cap(c));
      const has = w => { const k = new Set(chars(w)); return practice.filter(p => k.has(p)).length; };
      const hits = w => chars(w).filter(c => practice.includes(c)).length;
      const both = words.filter(w => has(w) === practice.length);
      // 両方入っている言葉を先に、足りなければ、その2つのキーをたくさん使う言葉で10語まで足す
      const rest = words.filter(w => has(w) > 0 && has(w) < practice.length).sort((a, b) => hits(b) - hits(a));
      const pick = both.length >= 10 ? both : both.concat(rest.slice(0, 10 - both.length));
      if (pick.length >= 3) { words = pick; practiceWords = pick.length; }
    }
    renderPractice();
  }

  let practiceWords = 0;
  function renderPractice() {
    const el = $("practiceNote"); if (!el) return;
    if (practice && practiceWords) {
      el.hidden = false;
      el.innerHTML = `練習中：「${practice.join("」と「")}」をまちがえやすい言葉だけ（${practiceWords}語）　<a href="#" id="practiceOff">ふつうにもどす</a>`;
      $("practiceOff").onclick = async ev => { ev.preventDefault(); practice = null; history.replaceState(null, "", "?level=" + level); await loadWords(); };
    } else { el.hidden = true; el.innerHTML = ""; }
  }

  // ①使う指で練習（初級〜上級）／②使う単語で練習（プログラミング・英単語）
  const TANGO = ["programming", "eitango", "eibun", "nihongo", "bunsho", "kigou"];
  const grpOf = lv => TANGO.includes(lv) ? "tango" : "yubi";
  let grp = grpOf(level);
  document.querySelectorAll(".grpBtn[data-grp]").forEach(b => b.onclick = () => {
    b.blur(); if (state === "play") return;
    if (state === "end") backToStart();   // 結果画面から押したら、スタートの箱にもどす
    showSettings(false);                  // 設定タブから、練習のタブにもどる
    grp = b.dataset.grp;
    // タブを開いただけでは、選んでいる練習は変えない（練習のボタンを押したときだけ変わる）
    renderLevels(); applyBg();
  });
  function renderLevels() {
    try { localStorage.setItem("neoLastLevel", level); localStorage.setItem("neoTop_" + grpOf(level), level); } catch (e) {}
    document.querySelectorAll(".grpBtn[data-grp]").forEach(b => b.classList.toggle("on", !settingsOpen && b.dataset.grp === grp));
    // 3段に分けて並べる（使う指：初級／中級／上級、使う単語：日本語／英語／プログラミング・記号）
    const ROW = { syokyu: 0, syokyu2: 0, cyukyu1: 1, jyokyu1: 2, nihongo: 0, bunsho: 0, eitango: 1, eibun: 1, programming: 2, kigou: 2 };
    // 成長記録（案B）と同じ：ボタンの中に挑戦した回数
    let recs = {}; try { recs = JSON.parse(localStorage.getItem("neoRecords") || "{}"); } catch (e) {}
    const img = n => `<img src="/te${n}.svg?v=2" alt="" width="${n === 5 ? 26 : 21}" height="24">`;
    const YUBI = { syokyu: [img(1), img(1)], syokyu2: [img(2), img(2)], cyukyu1: [img(4), img(3)], jyokyu1: [img(5), img(5)] };   // 文の左右に、左手・右手で使う指のマーク（右手は裏返して出す）
    const te = (id, c) => YUBI[id] ? `<span class="te ${c}" aria-hidden="true">${YUBI[id][c === "teL" ? 0 : 1]}</span>` : "";
    // 使う指のボタンの並び：ロゴ → 初級1 → 左手 → 文 → 右手
    const body = (id, name) => { if (!YUBI[id]) return name; const p = name.indexOf(" "); return `<span class="lvn">${name.slice(0, p)}</span><span class="lvt">${te(id, "teL")}${name.slice(p + 1)}${te(id, "teR")}</span>`; };
    const btn = ([id, name]) => `<button data-lv="${id}" class="${id === level ? "on" : ""}"><span class="cnt cntL" aria-hidden="true"><b>${(recs[id] || []).length}</b>回</span>${body(id, name)}<span class="cnt"><b>${(recs[id] || []).length}</b>回</span></button>`;
    const mine = LEVELS.filter(([id]) => grpOf(id) === grp);
    $("levels").dataset.grp = grp;
    const nm = (LEVELS.find(l => l[0] === level) || ["", ""])[1];
    if ($("nowLv")) $("nowLv").textContent = grpOf(level) === "yubi" ? `使う指「${nm.split(" ")[0]}」` : `使う単語「${nm}」`;
    $("levels").innerHTML = [0, 1, 2].map(r => `<div class="lvrow">${mine.filter(([id]) => (ROW[id] ?? 0) === r).map(btn).join("")}</div>`).join("");
    $("levels").querySelectorAll("button").forEach(b => b.onclick = async () => {
      level = b.dataset.lv; practice = null; history.replaceState(null, "", "?level=" + level);
      loadSpeed(); renderSpeed(); renderLevels(); applyBg(); await loadWords();
      b.blur();
    });
  }

  function renderTimes() {
    const T = [10, 20, 30, 60, 120, 0];   // バーの左から：10秒・20秒・30秒・1分・2分・∞
    const name = v => v === 0 ? "∞" : v < 60 ? v + "秒" : v / 60 + "分";
    const sel = $("timeSel");
    sel.value = String(Math.max(0, T.indexOf(gameSec)));
    $("timeVal").textContent = name(gameSec);
    sel.oninput = () => { gameSec = T[Number(sel.value)]; localStorage.setItem("scoutGameTime", gameSec); $("timeVal").textContent = name(gameSec); renderClock(); };
    sel.onchange = () => sel.blur();
  }

  function renderSpeed() {
    $("speedSel").value = cpm;
    $("speedVal").textContent = cpm;
    // 速さの目安（ふつうの人＝1分に約200回キーを打つ＝かな100文字）
    if ($("speedLv")) $("speedLv").textContent = cpm < 60 ? "初心者" : cpm < 90 ? "やや慣れてる人" : cpm < 130 ? "普通レベル" : cpm < 200 ? "速い人" : "達人";
  }

  function renderRule() {
    const el = $("ruleLives"); if (el) el.textContent = maxLives;
    const b = $("tglLives");   // 設定の「ライフ」ボタン：♥＝使える数、♡＝へらした分（いつも3つ並べて、はばが変わらないように）
    if (b) b.innerHTML = "ライフ：" + [0, 1, 2].map(i => i < maxLives ? "♥" : '<span class="lv-off">♡</span>').join("");
  }

  function renderToggles() {
    // ON／OFFの部分は同じはばにして、押してもボタンの大きさが変わらないようにする
    // 「〜：ON」と「〜：OFF」を同じ場所に重ねて、見えている方だけ出す（ボタンのはばはOFFに合わせ、文字はいつもまん中）
    const tg = (name, on) => `<span class="tg"><span${on ? "" : ' class="hid"'}>${name}：ON</span><span${on ? ' class="hid"' : ""}>${name}：OFF</span></span>`;
    $("tglSound").innerHTML = tg("音声", soundOn);
    $("tglManga").innerHTML = tg("漫画", mangaOn);
    $("tglSound").classList.toggle("off", !soundOn);
    $("tglManga").classList.toggle("off", !mangaOn);
    $("tglGuide").innerHTML = tg("キーガイドの色", guideOn);
    $("tglBg").innerHTML = tg("キーボード背景の色", bgOn);
    $("tglGuide").classList.toggle("off", !guideOn);
    $("tglBg").classList.toggle("off", !bgOn);
  }

  // 指ごとのキーの色（結果画面では、まちがえたキーの色を見やすくするため消す）
  function applyBg() {
    document.querySelectorAll("#keyboardBox .key").forEach(k => k.classList.remove("guide-index", "guide-middle", "guide-ring", "guide-pinky", "guide-thumb"));
    if (state !== "play" && !settingsOpen && grpOf(level) !== grp) return;   // 選んだ練習がもう一方のタブにあるときは、色を出さない
    if (bgOn && state !== "end" && typeof applyLevelGuide === "function") applyLevelGuide(TANGO.includes(level) ? "jyokyu1" : level);   // 使う単語の練習は、上級と同じ色（すべての指）
  }

  // 結果画面 → スタートの箱（レベル選択）にもどす
  function backToStart() {
    if (state !== "end") return;
    state = "idle"; rank = 0; lives = maxLives;
    $("endPanel").style.display = "none"; $("startPanel").style.display = "flex";
    clearMissColors(); renderStatus(); applyBg();
  }

  // 設定の箱：ボタンで開け閉め、外を押すと閉じる、ゲーム中は開かない
  // 設定タブ：選ぶと、箱の中は設定だけになる（レベルとスタートの案内はかくす）
  let settingsOpen = false;
  function showSettings(open) {
    const p = $("setPanel"), b = $("setBtn"); if (!p || !b) return;
    settingsOpen = !!open;
    try { localStorage.setItem("neoSetOpen", settingsOpen ? "1" : "0"); } catch (e) {}
    p.hidden = !open; b.classList.toggle("on", settingsOpen); b.setAttribute("aria-selected", settingsOpen ? "true" : "false");
    $("startPanel").classList.toggle("setmode", settingsOpen);
    document.querySelectorAll(".grpBtn[data-grp]").forEach(x => x.classList.toggle("on", !settingsOpen && x.dataset.grp === grp));
  }

  window.addEventListener("DOMContentLoaded", async () => {
    renderToggles();
    $("setBtn").onclick = e => { e.currentTarget.blur(); if (state === "play") return; if (state === "end") backToStart(); showSettings(true); applyBg(); };
    if (localStorage.getItem("neoSetOpen") === "1") showSettings(true);   // 設定タブを開いたまま移ったら、開いたままにする
    $("tglSound").onclick = e => { soundOn = !soundOn; localStorage.setItem("scoutGameSound", soundOn ? "1" : "0"); renderToggles(); e.currentTarget.blur(); };
    $("tglGuide").onclick = e => {
      guideOn = !guideOn; localStorage.setItem("scoutGameGuide", guideOn ? "1" : "0"); renderToggles(); e.currentTarget.blur();
      if (state === "play" && matcher) renderWord();
      else document.querySelectorAll("#keyboardBox .key.next").forEach(k => k.classList.remove("next"));
    };
    $("tglBg").onclick = e => { bgOn = !bgOn; localStorage.setItem("scoutGameBg", bgOn ? "1" : "0"); renderToggles(); applyBg(); e.currentTarget.blur(); };
    $("tglManga").onclick = e => { mangaOn = !mangaOn; localStorage.setItem("scoutGameManga", mangaOn ? "1" : "0"); renderToggles(); e.currentTarget.blur(); };
    // ハートを押すとライフをへらす／もどす（遊んでいないときだけ）
    $("lives").onclick = e => {
      const h = e.target.closest("span[data-i]");
      if (!h || !(state === "idle" || state === "end")) return;
      const i = Number(h.dataset.i);
      maxLives = i < maxLives ? Math.max(1, i) : i + 1;
      lives = maxLives; localStorage.setItem("scoutGameLives", maxLives); renderStatus(); renderRule();
    };
    // 設定の「ライフ」：押すたびに 3→2→1→3
    $("tglLives").onclick = e => {
      if (!(state === "idle" || state === "end")) return;
      maxLives = maxLives <= 1 ? 3 : maxLives - 1;
      lives = maxLives; localStorage.setItem("scoutGameLives", maxLives); renderStatus(); renderRule(); e.currentTarget.blur();
    };
    renderRule();
    // 1語の時間
    const sp = $("speedSel");
    loadSpeed(); renderSpeed();
    sp.oninput = () => { cpm = Number(sp.value); localStorage.setItem("neoSpeed_" + level, cpm); renderSpeed(); };
    sp.onchange = () => sp.blur();
    // 結果画面のボタン
    $("shareX").onclick = e => {
      e.currentTarget.blur();
      const u = "https://x.com/intent/tweet?text=" + encodeURIComponent(shareText) +
        "&url=" + encodeURIComponent(best > 0 ? `https://typingmasterneo.com/share/r${best}` : "https://typingmasterneo.com/") +   // 行った肩書きの漫画の絵がXに出る
        "&hashtags=" + encodeURIComponent("タイピングマスターNEO");
      kiroku("post_oshita", { level: level, katagaki: RANKS[best].t });
      window.open(u, "_blank", "noopener");
    };
    $("again").onclick = e => { e.currentTarget.blur(); if (state === "end" && words.length) { audio(); startGame(); } };
    $("toLevels").onclick = e => { e.currentTarget.blur(); backToStart(); };
    createKeyboard();
    applyBg();
    renderLevels(); renderTimes(); renderStatus(); renderRule();
    await loadWords();
  });
})();
