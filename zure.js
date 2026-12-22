/* ずれ表
   同じ単語を何度も打って、正解の文字を縦に揃え、一回で打てなかったキーを赤、間違えて押したキーをグレーで見る。
   打った順（flow）は game.js が記録し、ここは records.html が表にする。 */
(function () {
  function alts(tok) {
    if (typeof romaAlternatives === "function") return romaAlternatives(tok);
    return [tok];
  }

  // 受け付けた打ち方を、お題の文字へ対応させる。合わない1文字は別の打ち方（h→f など）。余った文字は -1。
  function mapHits(hit, canon) {
    const n = hit.length, m = canon.length;
    const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
    for (let i = 0; i <= n; i++) dp[i][0] = i;
    for (let j = 0; j <= m; j++) dp[0][j] = j;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      const sub = dp[i - 1][j - 1] + (hit[i - 1] === canon[j - 1] ? 0 : 1);
      dp[i][j] = Math.min(sub, dp[i - 1][j] + 1, dp[i][j - 1] + 1);
    }
    const map = Array(n).fill(-1);
    let i = n, j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (hit[i - 1] === canon[j - 1] ? 0 : 1)) {
        map[i - 1] = j - 1; i--; j--;
      } else if (j > 0 && dp[i][j] === dp[i][j - 1] + 1) j--;
      else i--;
    }
    return map;
  }

  // 1回分。letters はお題の文字。hits はその位置を打てたか。gaps[i] は i 番の文字の前のまちがい（最後は全部のあと）。
  function alignOne(roma, typed) {
    const tokens = String(roma || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
    const letters = [];
    tokens.forEach(t => { const c = t === "_" ? " " : t; for (const ch of c) letters.push(ch); });
    const hits = letters.map(() => false);
    const gaps = Array.from({ length: letters.length + 1 }, () => []);
    let ti = 0, sofar = "", cands = tokens.length ? alts(tokens[0]).slice() : [];
    let base = 0, ev = [];

    function place(canon) {
      const hitStr = ev.filter(e => e.t === "h").map(e => e.ch).join("");
      const map = mapHits(hitStr, canon);
      const buckets = Array.from({ length: hitStr.length + 1 }, () => []);
      let seen = 0;
      ev.forEach(e => { if (e.t === "m") buckets[seen].push(e.ch); else seen++; });
      if (!map.some(x => x >= 0)) { gaps[base].push(...buckets[0]); return; }
      let hi = 0;
      for (let ci = 0; ci < canon.length; ci++) {
        const miss = [];
        while (hi < map.length && (map[hi] === -1 || map[hi] < ci)) { miss.push(...buckets[hi]); hi++; }
        if (hi < map.length && map[hi] === ci) { miss.push(...buckets[hi]); hits[base + ci] = true; hi++; }
        gaps[base + ci].push(...miss);
      }
      const rest = [];
      while (hi < map.length) { rest.push(...buckets[hi]); hi++; }
      rest.push(...(buckets[hi] || []));
      gaps[base + canon.length].push(...rest);
    }

    function close(advance) {
      if (ti >= tokens.length) return;
      const canon = tokens[ti] === "_" ? " " : tokens[ti];
      place(canon);
      base += canon.length;
      ev = [];
      if (!advance) { ti = tokens.length; return; }
      ti++; sofar = "";
      cands = ti < tokens.length ? alts(tokens[ti]).slice() : [];
    }

    const s = String(typed || "").toLowerCase();
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ti >= tokens.length) { gaps[letters.length].push(ch); continue; }
      const next = sofar + ch;
      const ext = cands.filter(c => c.startsWith(next));
      if (ext.length) {
        sofar = next; ev.push({ t: "h", ch });
        const complete = ext.includes(next);
        const longer = ext.some(c => c.length > next.length);
        if (complete && (!longer || ti === tokens.length - 1)) close(true);
      } else if (sofar && cands.includes(sofar)) {
        close(true); i--;
      } else ev.push({ t: "m", ch });
    }
    if (ti < tokens.length && (ev.length || sofar)) close(false);
    return { letters, hits, gaps };
  }

  // 同じまちがい文字だけを、同じ列に揃える（違う文字は同じ列にしない）
  function scs(a, b) {
    const n = a.length, m = b.length;
    const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
    for (let i = 0; i <= n; i++) dp[i][0] = i;
    for (let j = 0; j <= m; j++) dp[0][j] = j;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.min(dp[i - 1][j], dp[i][j - 1]) + 1;
    }
    let i = n, j = m; const out = [];
    while (i || j) {
      if (i && j && a[i - 1] === b[j - 1] && dp[i][j] === dp[i - 1][j - 1] + 1) { out.push(a[i - 1]); i--; j--; }
      else if (i && dp[i][j] === dp[i - 1][j] + 1) { out.push(a[i - 1]); i--; }
      else { out.push(b[j - 1]); j--; }
    }
    return out.reverse().join("");
  }

  function place(seq, s) {
    const cells = Array(seq.length).fill("");
    let k = 0;
    for (let c = 0; c < seq.length; c++) if (k < s.length && s[k] === seq[c]) { cells[c] = s[k]; k++; }
    return cells;
  }

  // 何回分も揃えた結果。色は、その列に同じまちがいが何回あるか。
  function zureModel(roma, tries) {
    const data = (tries || []).map(t => alignOne(roma, t));
    const letters = data.length ? data[0].letters : alignOne(roma, "").letters;
    const nGap = letters.length + 1;
    const supers = [];
    const counts = [];
    for (let g = 0; g < nGap; g++) {
      let seq = "";
      data.forEach(row => { seq = scs(seq, row.gaps[g].join("")); });
      supers.push(seq);
      const placed = data.map(row => place(seq, row.gaps[g].join("")));
      counts.push([...seq].map((_, c) => placed.reduce((n, cells) => n + (cells[c] ? 1 : 0), 0)));
    }
    return { letters, supers, counts, rows: data };
  }

  // table 要素の中に、ずれ表を作る
  function zureFill(table, roma, tries) {
    const model = zureModel(roma, tries);
    const { letters, supers, rows } = model;
    table.replaceChildren();
    table.className = "zure";
    function lab(tr, text) {
      const td = document.createElement("td");
      td.className = "lab"; td.textContent = text; tr.appendChild(td);
    }
    function addGap(tr, g, ri, head) {
      const seq = supers[g];
      const cells = ri == null ? [...seq] : place(seq, rows[ri].gaps[g].join(""));
      cells.forEach((ch, c) => {
        const el = document.createElement(head ? "th" : "td");
        el.className = ch ? "g x" : "g"; el.textContent = ch;
        tr.appendChild(el);
      });
    }
    const ans = document.createElement("tr");
    lab(ans, "正解");
    for (let g = 0; g < letters.length; g++) {
      for (let c = 0; c < supers[g].length; c++) { const td = document.createElement("td"); td.className = "g"; ans.appendChild(td); }
      const td = document.createElement("td");
      td.className = rows.some(row => row.gaps[g].length) ? "ok red" : "ok"; td.textContent = letters[g];
      ans.appendChild(td);
    }
    for (let c = 0; c < supers[letters.length].length; c++) { const td = document.createElement("td"); td.className = "g"; ans.appendChild(td); }
    table.appendChild(ans);
    rows.forEach((row, ri) => {
      const tr = document.createElement("tr");
      lab(tr, String(ri + 1));
      for (let g = 0; g < letters.length; g++) {
        addGap(tr, g, ri, false);
        // 何回目も省かずに1行ずつ出す。打てたところは文字、赤は一回で打てなかったところ
        const td = document.createElement("td");
        td.className = row.gaps[g].length ? "ok red" : "ok";
        if (row.hits[g]) td.textContent = letters[g];
        tr.appendChild(td);
      }
      addGap(tr, letters.length, ri, false);
      table.appendChild(tr);
    });
    return model;
  }

  /* 総括コメント：1回の遊びの全部の単語をまとめて数え、苦手キーと、その前に押したキーを文にする */
  const KEYROWS = [["1234567890-^", 0], ["qwertyuiop@[", 0.5], ["asdfghjkl;:]", 0.75], ["zxcvbnm,./", 1.25]];
  const YUBI = [["左の小指", "1qaz"], ["左の薬指", "2wsx"], ["左の中指", "3edc"], ["左の人差し指", "45rtfgvb"],
    ["右の人差し指", "67yuhjnm"], ["右の中指", "8ik,"], ["右の薬指", "9ol."], ["右の小指", "0p;/-^@[:]"]];
  function keyPos(k) {
    for (let y = 0; y < KEYROWS.length; y++) { const x = KEYROWS[y][0].indexOf(k); if (x >= 0) return [x + KEYROWS[y][1], y]; }
    return null;
  }
  function tonari(a, b) {
    const p = keyPos(a), q = keyPos(b);
    return !!(p && q && a !== b && Math.abs(p[1] - q[1]) <= 1 && Math.abs(p[0] - q[0]) <= 1);
  }
  function zureSoukatsu(rec) {
    const flow = ((rec && rec.flow) || []).filter(a => a && a.r && a.k);
    if (!flow.length) return [];
    let extra = 0, clean = 0;
    const before = {};
    flow.forEach(a => {
      const m = zureModel(a.r, [a.k]);
      let n = 0;
      m.rows[0].gaps.forEach((g, i) => g.forEach(c => {
        n++;
        const t = m.letters[i];
        if (t) { const b = before[t] || (before[t] = {}); b[c] = (b[c] || 0) + 1; }
      }));
      extra += n;
      if (!n) clean++;
    });
    const sum = `${flow.length}語のうち、ノーミスは${clean}語。まちがえて押したキーは${extra}回。`;
    const miss = Object.entries(rec.miss || {}).sort((a, b) => b[1] - a[1]);
    if (!extra || !miss.length) return ["ずれはありませんでした。次は速さを上げましょう。", sum];
    const top = miss[0][1];
    if (top < 2) return ["決まったくせは、まだ出ていません。", sum];
    const worst = miss.filter(x => x[1] === top).slice(0, 3).map(x => x[0]);
    const lines = [`苦手キーは「${worst.join("」「")}」（${top}回${worst.length > 1 ? "ずつ" : ""}）`, sum];
    const key = worst[0].toLowerCase();
    const pre = Object.entries(before[key] || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (pre.length) lines.push(`「${worst[0]}」の前に、${pre.map(x => `${x[0]}（${x[1]}回）`).join("・")}を押しています。`);
    const near = pre.map(x => x[0]).filter(c => tonari(c, key));
    const yubi = YUBI.find(y => y[1].includes(key));
    if (near.length) lines.push(`${near.join("・")} は ${worst[0]} のすぐ隣です。${yubi ? yubi[0] + "で、" : ""}${worst[0]} の位置をゆっくり確かめて打ちましょう。`);
    else if (yubi) lines.push(`${worst[0]} は${yubi[0]}です。次はゆっくり、正確に打ちましょう。`);
    return lines;
  }

  window.zureSoukatsu = zureSoukatsu;
  window.zureModel = zureModel;
  window.zureFill = zureFill;
})();
