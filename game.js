/* =========================
   スカウトタイピング（ゲームモードのためし版）
   ・1つの言葉ごとに制限時間。通りすぎる前に打つ
   ・3つ続けて打てると、肩書きが1つ上がる（スカウトの漫画が出る）
   ・通りすぎると肩書きが1つ下がり、♥が1つへる。♥が0で終わり
   ・1回ごとの記録は neoRecords にレベル別にためる（records.html で見る）
========================= */
(function () {
  const RANKS = [
    { t: "無職" },
    { t: "正社員", say: "は、はやい…！<br>うちの正社員に<br>なりませんか！？", sfx: "ガタッ", imp: "正社員!!" },
    { t: "課長", say: "な、なにぃ！？<br>課長の席を用意します！", sfx: "ザワッ", imp: "課長!!" },
    { t: "部長", say: "ま、待ってくれ！<br>部長でどうだ！！", sfx: "ドドド", imp: "部長!!" },
    { t: "社長", say: "こ、この指は…<br>社長になってくれ！！", sfx: "ゴゴゴ", imp: "社長!!!" },
    { t: "都知事", say: "都民があなたを<br>待っている…！<br>都知事に！！", sfx: "ワァァ", imp: "都知事!!!" },
    { t: "大臣", say: "国が動いた…！<br>大臣に任命する！！", sfx: "ズオォ", imp: "大臣!!!" },
    { t: "総理", say: "総理……！<br>この国をたのむ！！", sfx: "ドォン", imp: "総理!!!!" },
    { t: "大王", say: "ひれ伏せ！<br>新たな大王の誕生だ！！", sfx: "ゴゴゴゴ", imp: "大王!!!!" },
    { t: "皇帝", say: "世界が…あなたを<br>皇帝と呼んでいる！！", sfx: "バァーン", imp: "皇帝!!!!!" },
    { t: "神", say: "か、神………！！！", sfx: "カッ", imp: "神!!!!!!" }
  ];
  const DOWN_SAY = ["ああっ…<br>話はなかったことに…", "…ちょっと<br>考えさせてください", "あれ…？<br>さっきの勢いは…？"];

  const LEVELS = [
    ["syokyu", "初級1 人差指のみ"], ["syokyu2", "初級2 人差指＋中指"],
    ["cyukyu1", "中級 人差指＋中指＋薬指（＋小指少）"], ["jyokyu1", "上級 全ての指"],
    ["programming", "プログラミング .txtなど"], ["eitango", "英単語 よく使う言葉"]
  ];
  const NEED = 3;      // 何回続けて打てたら肩書きが上がるか
  const LIVES = 3;   // ライフの最大
  // ライフの数（1〜3）と、1語の時間の倍率（0.5〜2.0）は、遊ぶ人が決められる
  let maxLives = Math.min(3, Math.max(1, Number(localStorage.getItem("scoutGameLives")) || 3));
  // スピード＝「神」になるときに必要な速さ（かな文字/分）。レベルごとにおすすめがあり、自分で変えられる
  const SPEED_DEF = { syokyu: 50, syokyu2: 50, cyukyu1: 50, jyokyu1: 50, programming: 50, eitango: 50 };
  let cpm = 90;
  // ゲーム全体の時間（秒）。0 = なし（神になるか♥がなくなるまで）
  const savedTime = localStorage.getItem("scoutGameTime");   // 最初は1分
  let gameSec = savedTime !== null && [0, 10, 20, 30, 60, 120].includes(Number(savedTime)) ? Number(savedTime) : 60;
  let clock = null;
  function loadSpeed() { cpm = Math.min(300, Math.max(30, Number(localStorage.getItem("neoSpeed_" + level)) || SPEED_DEF[level])); }

  let level = new URLSearchParams(location.search).get("level") || "syokyu";
  if (!LEVELS.some(l => l[0] === level)) level = "syokyu";

  let words = [], order = [], wi = 0;
  let state = "idle"; // idle / play / show / end
  let rank = 0, best = 0, streak = 0, lives = maxLives, cleared = 0;
  let shareText = "";
  let matcher = null, prev = null, typed = "";
  let limitMs = 0, startAt = 0, raf = 0;
  // 結果画面の分析用
  let gameStart = 0, mangaMs = 0, godMs = 0;
  let okKeys = 0, missKeys = 0, missMap = {}, hitMap = {}, typeMs = 0, wordRun = 0, maxWordRun = 0, maxCombo = 0, timeouts = 0;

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
  let combo = 0;
  function noteFreq(n) {
    n = Math.min(n, 20);                                   // 3オクターブくらいで止める
    const semi = Math.floor(n / 7) * 12 + SCALE[n % 7];
    return 392 * Math.pow(2, semi / 12);                   // 低いソから始める
  }
  const SND = {
    key: () => { tone(noteFreq(combo), 0.09, "triangle", 0.09); combo++; },
    // 言葉を打ち終えたら「ピロリン↑」（今の高さから、さらに上がる）
    clear: () => { const b = combo; [0, 2, 4].forEach((d, i) => setTimeout(() => tone(noteFreq(b + d) * 2, 0.1, "square", 0.05), i * 55)); },
    resetCombo: () => { combo = 0; },
    miss: () => tone(140, 0.12, "square", 0.08),
    up: (r) => { tone(70, 0.5, "sine", 0.5, 40); noise(0.35, 0.3, 300);
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f * (1 + r * 0.04), 0.18, "square", 0.08), 120 + i * 70)); },
    down: () => { tone(400, 0.5, "sawtooth", 0.08, 90); },
    end: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.25, "triangle", 0.12), i * 180))
  };

  /* ---------- スカウトマンの絵（その場でかく） ---------- */
  function chara(r, down) {
    const k = Math.min(r, 10) / 10;              // 上の肩書きほど、おどろきが大きい
    const eye = down ? 4 : 7 + k * 9;
    const mouth = down ? `<path d="M88 150 q22 -14 44 0" stroke="#111" stroke-width="5" fill="none"/>`
                       : `<ellipse cx="110" cy="152" rx="${12 + k * 10}" ry="${10 + k * 14}" fill="#7f1d1d" stroke="#111" stroke-width="4"/>`;
    let sweat = "";
    const n = down ? 1 : 1 + Math.round(k * 4);
    for (let i = 0; i < n; i++) {
      const x = i % 2 ? 168 + i * 4 : 44 - i * 4, y = 70 + i * 14;
      sweat += `<path d="M${x} ${y} q8 14 0 20 q-8 -6 0 -20z" fill="#93c5fd" stroke="#111" stroke-width="2"/>`;
    }
    return `<svg viewBox="0 0 220 260" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 260 q10 -70 90 -76 q80 6 90 76z" fill="#1f2937" stroke="#111" stroke-width="5"/>
      <path d="M92 186 l18 40 l18 -40z" fill="#fff" stroke="#111" stroke-width="3"/>
      <path d="M104 196 l6 40 l6 -40z" fill="#dc2626" stroke="#111" stroke-width="2"/>
      <ellipse cx="110" cy="112" rx="66" ry="74" fill="#fde7c8" stroke="#111" stroke-width="5"/>
      <path d="M44 96 q6 -62 70 -60 q56 2 64 56 q-30 -30 -70 -26 q-40 2 -64 30z" fill="#111"/>
      <circle cx="84" cy="112" r="${eye}" fill="#fff" stroke="#111" stroke-width="4"/>
      <circle cx="136" cy="112" r="${eye}" fill="#fff" stroke="#111" stroke-width="4"/>
      <circle cx="84" cy="112" r="${Math.max(2, eye / 3)}" fill="#111"/>
      <circle cx="136" cy="112" r="${Math.max(2, eye / 3)}" fill="#111"/>
      <path d="M66 ${88 - k * 8} l30 ${down ? 8 : -6}" stroke="#111" stroke-width="5"/>
      <path d="M154 ${88 - k * 8} l-30 ${down ? 8 : -6}" stroke="#111" stroke-width="5"/>
      ${mouth}${sweat}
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
    $("roma").innerHTML = `<span class="done">${typed}</span><span class="rest">${rest}</span>`;
    // 次に押すキー：枠に色（押したキーの黄色は今まで通り keyboard.js が光らせる）
    document.querySelectorAll("#keyboardBox .key.next").forEach(k => k.classList.remove("next"));
    const nk = matcher.isDone() ? "" : matcher.nextKey();
    if (nk && guideOn) document.querySelectorAll(`#keyboardBox .key[data-key="${nk.toUpperCase()}"]`).forEach(k => k.classList.add("next"));
  }

  function nextWord() {
    if (wi >= order.length) { order = shuffle(words.map((_, i) => i)); wi = 0; }
    const w = words[order[wi++]];
    prev = matcher; matcher = new RomaMatcher(w.roma); typed = "";
    $("hira").textContent = w.hira;
    const el = $("word"); el.className = "word"; void el.offsetWidth; el.className = "word enter";
    renderWord();
    // 1つの言葉の時間：ローマ字の長さに合わせる。上の肩書きほど少しきびしく
    const len = w.roma.replace(/\s+/g, "").length;
    // 神のときは選んだスピードちょうど、無職のときはその6割。1かな＝2キーとして計算。読む時間に1.2秒
    const keysPerSec = cpm * 2 / 60 * (0.6 + 0.4 * rank / (RANKS.length - 1));
    limitMs = (1.2 + len / keysPerSec) * 1000;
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

  function passBy() {
    state = "show";
    $("word").className = "word pass";
    timeouts++; wordRun = 0;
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
        showManga(rank, false, () => endGame(true), 3000);
      } else showManga(rank, false, () => { state = "play"; nextWord(); });
    } else {
      setTimeout(() => { if (state === "play") nextWord(); }, 180);
    }
  }

  function showManga(r, down, done, holdMs) {
    if (!mangaOn) {                        // 漫画OFF：音だけ鳴らして、すぐ次へ
      down ? SND.down() : SND.up(r);
      const w = holdMs ? 600 : 250; mangaMs += w; setTimeout(done, w);
      return;
    }
    const m = $("manga");
    m.className = "manga show" + (down ? " down" : "");
    // 漫画は右上のスポンサー枠の上に出す（キーボードやお題をかくさない）。枠が見えない画面では今まで通り真ん中
    const ad = document.querySelector("#ad-space-right-bottom"), box = ad && ad.parentElement, rc = box && box.getBoundingClientRect();
    const koma = m.querySelector(".koma");
    if (rc && rc.width > 150 && rc.bottom > 0 && rc.top < innerHeight) {
      m.classList.add("side");
      m.style.inset = "auto"; m.style.left = rc.left + "px"; m.style.top = Math.max(0, rc.top) + "px"; m.style.width = rc.width + "px";
      // スポンサー枠と同じ大きさ（はば・高さ）にする
      const z = rc.width / 770; koma.style.zoom = z; koma.style.height = (rc.height / z - 10) + "px";
    } else { m.style.cssText = ""; koma.style.zoom = ""; koma.style.height = ""; }
    $("chara").innerHTML = chara(r, down);
    $("bubble").innerHTML = down ? DOWN_SAY[Math.floor(Math.random() * DOWN_SAY.length)] : RANKS[r].say;
    $("sfx").textContent = down ? "ガクッ" : RANKS[r].sfx;
    $("impact").textContent = down ? `${RANKS[r].t}に…` : RANKS[r].imp;
    // アニメーションを毎回やり直す
    ["impact"].forEach(id => { const e = $(id); e.style.animation = "none"; void e.offsetWidth; e.style.animation = ""; });
    down ? SND.down() : SND.up(r);
    const ms = holdMs || (down ? 1300 : 1900);
    mangaMs += ms;
    setTimeout(() => { m.className = "manga"; done(); }, ms);
  }

  /* ---------- 1回ごとの記録を、レベル別にためていく（「あなたの成長記録」で見る） ---------- */
  function saveRecord(clear) {
    if (okKeys + missKeys === 0) return;               // 1キーも打っていない回は残さない
    const all = JSON.parse(localStorage.getItem("neoRecords") || "{}");
    if (!all[level]) all[level] = [];
    const sec = typeMs / 1000;
    all[level].push({
      date: new Date().toISOString(),
      best: RANKS[best].t,
      clear: !!clear,
      godMs: clear ? Math.round(godMs) : null,
      words: cleared,
      speed: sec > 0 ? Math.round(okKeys / sec * 10) / 10 : 0,
      acc: Math.round(okKeys / (okKeys + missKeys) * 100),
      timeouts: timeouts,
      lives: maxLives,
      cpm: cpm,
      time: gameSec,
      miss: missMap
    });
    try { localStorage.setItem("neoRecords", JSON.stringify(all)); } catch (e) { /* いっぱいのときは保存しない（ゲームは止めない） */ }
  }

  function fmtTime(ms) {
    const t = Math.round(ms / 100) / 10, m = Math.floor(t / 60), sec = (t - m * 60).toFixed(1);
    return m > 0 ? `${m}分${sec}秒` : `${sec}秒`;
  }

  // 途中でページを離れたときも、それまでの分を1回として記録する
  window.addEventListener("pagehide", () => {
    if (state === "play" || state === "show") { state = "end"; saveRecord(false); }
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

  function endGame(clear) {
    if (state === "end") return;
    state = "end";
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
      $("resultSub").innerHTML = `神まで <b style="font-size:26px;color:#111">${fmtTime(godMs)}</b>`;
      if (!oldT || godMs < oldT) {
        localStorage.setItem(tKey, Math.round(godMs));
        $("resultSub").innerHTML += oldT ? `<br><b>最速タイム更新！</b>（前回の最速：${fmtTime(oldT)}）` : "<br><b>はじめてのクリア！</b>";
      } else $("resultSub").innerHTML += `<br>最速タイム：${fmtTime(oldT)}`;
    } else {
      SND.end();
      $("resultPre").textContent = clear === "time" ? `あなたは ${cpm}文字/分・${gameSec < 60 ? gameSec + "秒" : gameSec / 60 + "分"} で` : `あなたは ${cpm}文字/分 で`;
      $("resultTitle").textContent = `「${RANKS[best].t}」`;
      $("resultSub").innerHTML = `まで行きました（打てた言葉：${cleared}こ）`;
      if (best > old) $("resultSub").innerHTML += "　<b>自己ベスト更新！</b>";
      else if (old > 0) $("resultSub").innerHTML += `　自己ベスト：「${RANKS[old].t}」`;
    }
    // Xにポストする文（ボタンを押すとXの投稿画面が開く。投稿するかは本人が決める）
    const lvName = (LEVELS.find(l => l[0] === level) || ["", ""])[1].split(" ")[0];
    shareText = clear === true
      ? `タイピングマスターNEO（${lvName}）で、${cpm}文字/分で「神」になりました！神まで ${fmtTime(godMs)}`
      : `タイピングマスターNEO（${lvName}）で、${cpm}文字/分で「${RANKS[best].t}」まで行きました！`;
    $("endPanel").style.display = "flex";
    showAnalysis();
  }

  /* ---------- 結果の分析（左右に数字、下のキーボードにまちがえたキーを色分け） ---------- */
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
    $("endLeft").innerHTML = tile("速さ", speed, " キー/秒") + tile("正確さ", acc, " %");
    $("endRight").innerHTML = tile("最大連続", maxWordRun, " 語") + tile("時間切れ", timeouts, " 回");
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
    $("missLegend").innerHTML = weak.length
      ? `数字＝まちがえた回数/打った回数　色＝まちがえた回数：<span><i style="background:#fed7aa"></i>1回</span><span><i style="background:#fb923c"></i>2回</span><span><i style="background:#dc2626"></i>3回以上</span>`
      : "まちがえたキーはありません！";
    $("missLegend").style.display = "flex";
  }

  function startGame() {
    SND.resetCombo(); rank = 0; best = 0; streak = 0; lives = maxLives; cleared = 0; prev = null; matcher = null; $("speedSel").disabled = true; $("timeSel").disabled = true;
    order = shuffle(words.map((_, i) => i)); wi = 0;
    gameStart = performance.now(); mangaMs = 0; godMs = 0;
    okKeys = 0; missKeys = 0; missMap = {}; hitMap = {}; typeMs = 0; wordRun = 0; maxWordRun = 0; maxCombo = 0; timeouts = 0;
    $("startPanel").style.display = "none"; $("endPanel").style.display = "none";
    showSettings(false);
    clearMissColors();
    state = "play";
    applyBg();
    renderStatus();
    clearInterval(clock); clock = setInterval(checkClock, 200);
    nextWord();
  }

  /* ---------- キー入力 ---------- */
  document.addEventListener("keydown", e => {
    if (e.code === "Space") e.preventDefault();
    if ((state === "idle" || state === "end") && e.code === "Space") { if (!words.length) return; audio(); startGame(); return; }   // 言葉を読みこむ前は始めない
    if (state !== "play" || !matcher || e.key.length !== 1) return;
    const key = e.key.toLowerCase();
    if (RomaMatcher.isExtraN(prev, matcher, key)) { prev = null; return; }
    prev = null;
    const target = matcher.nextKey();
    if (matcher.press(key)) {
      typed += key; okKeys++; hitMap[key.toUpperCase()] = (hitMap[key.toUpperCase()] || 0) + 1; SND.key(); maxCombo = Math.max(maxCombo, combo);
      if (matcher.isDone()) { cancelAnimationFrame(raf); wordClear(); }
      else renderWord();
    } else {
      streak = 0; wordRun = 0; missKeys++; if (target) { missMap[target.toUpperCase()] = (missMap[target.toUpperCase()] || 0) + 1; hitMap[target.toUpperCase()] = (hitMap[target.toUpperCase()] || 0) + 1; }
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

  async function loadWords() {
    try {
      const res = await fetch(`${level}.txt`);
      const text = await res.text();
      words = text.trim().split("\n").map(l => { const [h, r] = l.split(","); return { hira: (h || "").trim(), roma: (r || "").trim() }; }).filter(w => w.hira && w.roma);
    } catch (e) { words = [{ hira: "ふゆ", roma: "fu yu" }]; }
  }

  // ①使う指で練習（初級〜上級）／②使う単語で練習（プログラミング・英単語）
  const TANGO = ["programming", "eitango"];
  const grpOf = lv => TANGO.includes(lv) ? "tango" : "yubi";
  let grp = grpOf(level);
  document.querySelectorAll(".grpBtn").forEach(b => b.onclick = async () => {
    b.blur(); if (state === "play") return;
    grp = b.dataset.grp;
    if (grpOf(level) !== grp) {   // ちがう組に切りかえたら、その組の最初のレベルにする
      level = LEVELS.find(l => grpOf(l[0]) === grp)[0]; history.replaceState(null, "", "?level=" + level);
      loadSpeed(); renderSpeed(); applyBg(); await loadWords();
    }
    renderLevels();
  });
  function renderLevels() {
    document.querySelectorAll(".grpBtn").forEach(b => b.classList.toggle("on", b.dataset.grp === grp));
    $("levels").innerHTML = LEVELS.filter(([id]) => grpOf(id) === grp).map(([id, name]) => `<button data-lv="${id}" class="${id === level ? "on" : ""}">${name}</button>`).join("");
    $("levels").querySelectorAll("button").forEach(b => b.onclick = async () => {
      level = b.dataset.lv; history.replaceState(null, "", "?level=" + level);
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
  }

  function renderRule() {
    const el = $("ruleLives"); if (el) el.textContent = maxLives;
  }

  function renderToggles() {
    $("tglSound").textContent = "音声：" + (soundOn ? "ON" : "OFF");
    $("tglManga").textContent = "漫画：" + (mangaOn ? "ON" : "OFF");
    $("tglSound").classList.toggle("off", !soundOn);
    $("tglManga").classList.toggle("off", !mangaOn);
    $("tglGuide").textContent = "ガイド：" + (guideOn ? "ON" : "OFF");
    $("tglBg").textContent = "背景：" + (bgOn ? "ON" : "OFF");
    $("tglGuide").classList.toggle("off", !guideOn);
    $("tglBg").classList.toggle("off", !bgOn);
  }

  // 指ごとのキーの色（結果画面では、まちがえたキーの色を見やすくするため消す）
  function applyBg() {
    document.querySelectorAll("#keyboardBox .key").forEach(k => k.classList.remove("guide-index", "guide-middle", "guide-ring", "guide-pinky", "guide-thumb"));
    if (bgOn && state !== "end" && typeof applyLevelGuide === "function") applyLevelGuide(level);
  }

  // 設定の箱：ボタンで開け閉め、外を押すと閉じる、ゲーム中は開かない
  function showSettings(open) {
    const p = $("setPanel"), b = $("setBtn"); if (!p || !b) return;
    p.hidden = !open; b.setAttribute("aria-expanded", open ? "true" : "false");
  }

  window.addEventListener("DOMContentLoaded", async () => {
    renderToggles();
    $("setBtn").onclick = e => { e.currentTarget.blur(); if (state === "play") return; showSettings($("setPanel").hidden); };
    document.addEventListener("click", e => { if (!e.target.closest(".setwrap")) showSettings(false); });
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
    // 1語の時間
    const sp = $("speedSel");
    loadSpeed(); renderSpeed();
    sp.oninput = () => { cpm = Number(sp.value); localStorage.setItem("neoSpeed_" + level, cpm); renderSpeed(); };
    sp.onchange = () => sp.blur();
    // 結果画面のボタン
    $("shareX").onclick = e => {
      e.currentTarget.blur();
      const u = "https://x.com/intent/tweet?text=" + encodeURIComponent(shareText) +
        "&url=" + encodeURIComponent("https://typingmasterneo.com/") + "&hashtags=" + encodeURIComponent("タイピングマスターNEO");
      window.open(u, "_blank", "noopener");
    };
    $("again").onclick = e => { e.currentTarget.blur(); if (state === "end" && words.length) { audio(); startGame(); } };
    $("toLevels").onclick = e => {
      e.currentTarget.blur(); if (state !== "end") return;
      state = "idle"; rank = 0; lives = maxLives;
      $("endPanel").style.display = "none"; $("startPanel").style.display = "flex";
      clearMissColors(); renderStatus(); applyBg();
    };
    createKeyboard();
    applyBg();
    renderLevels(); renderTimes(); renderStatus(); renderRule();
    await loadWords();
  });
})();
