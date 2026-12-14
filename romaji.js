/* =========================
   ローマ字の別の打ち方も正解にする
   （お題の表示は元のまま。fu／hu、tsu／tu、jo／jyo などどちらでも進む）
   お題のローマ字は、かなごとにスペースで区切ってある前提（例：「fu yu」）
========================= */
(function () {
  const GROUPS = [
    ["fu", "hu"],
    ["tsu", "tu"],
    ["chi", "ti"],
    ["shi", "si"],
    ["ji", "zi"],
    ["ja", "jya", "zya"], ["ju", "jyu", "zyu"], ["jo", "jyo", "zyo"], ["je", "jye", "zye"],
    ["cha", "tya", "cya"], ["chu", "tyu", "cyu"], ["cho", "tyo", "cyo"], ["che", "tye", "cye"],
    ["sha", "sya"], ["shu", "syu"], ["sho", "syo"], ["she", "sye"]
  ];
  // 長いものから先に調べる（「chu」を「chi」より先に、など）
  const MEMBERS = [];
  GROUPS.forEach(g => g.forEach(m => MEMBERS.push([m, g])));
  MEMBERS.sort((a, b) => b[0].length - a[0].length);

  function uniq(list) {
    return list.filter((v, i) => list.indexOf(v) === i);
  }

  // 1つのかなのまとまり（スペースで区切った1つ）の、正解にする打ち方の一覧。元の書き方を先頭に
  function alternatives(tok) {
    if (tok === "_") return [" "];   // 「_」はスペースキー（英語の文章）
    if (tok === "n" || tok === "nn") return uniq([tok, "n", "nn"]);
    // 小さい「っ」：先頭の子音が2つ重なっている（sshi、kko など）
    if (tok.length > 2 && tok[0] === tok[1] && !"aiueon".includes(tok[0])) {
      return uniq([tok].concat(alternatives(tok.slice(1)).map(a => a[0] + a)));
    }
    for (const [m, g] of MEMBERS) {
      if (tok.startsWith(m)) {
        const rest = tok.slice(m.length);
        return uniq([tok].concat(g.map(x => x + rest)));
      }
    }
    return [tok];
  }

  function RomaMatcher(roma) {
    this.tokens = String(roma || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
    this.ti = 0;      // 今打っているまとまりの番号
    this.typed = "";  // そのまとまりで打った文字
    this.cands = this.tokens.length ? alternatives(this.tokens[0]) : [];
  }

  RomaMatcher.prototype.isDone = function () {
    return this.ti >= this.tokens.length;
  };

  RomaMatcher.prototype._advance = function () {
    // 最後の「ん」を n 1つで打ち終えたか（次の言葉の最初に n をもう1つ打っても、まちがいにしない）
    this.endedWithN = this.ti === this.tokens.length - 1 && this.typed === "n" && this.cands.includes("nn");
    this.ti++;
    this.typed = "";
    this.cands = this.isDone() ? [] : alternatives(this.tokens[this.ti]);
  };

  // 1キー押したとき。正解なら true
  RomaMatcher.prototype.press = function (k) {
    if (this.isDone() || !k || k.length !== 1) return false;
    const next = this.typed + k;
    const ext = this.cands.filter(c => c.startsWith(next));
    if (ext.length) {
      this.typed = next;
      const complete = ext.includes(next);
      const longer = ext.some(c => c.length > next.length);
      const isLast = this.ti === this.tokens.length - 1;
      if (complete && (!longer || isLast)) this._advance();
      return true;
    }
    // 「n」のあと、次のかなを打ち始めた場合など：今のまとまりは打ち終わっているので次へ進む
    if (this.typed && this.cands.includes(this.typed)) {
      this._advance();
      return this.press(k);
    }
    return false;
  };

  // 今打っているまとまりの、残りの表示（元の書き方を優先。別の打ち方の途中ならその残り）
  RomaMatcher.prototype._currentRest = function () {
    if (this.isDone()) return "";
    const pick = this.cands.find(c => c.startsWith(this.typed)) || this.tokens[this.ti];
    if (this.typed && this.cands.includes(this.typed)) return ""; // 「n」を打った直後（nn も可）
    return pick.slice(this.typed.length);
  };

  // 画面に出す、残りのローマ字（まだ打っていない部分は元の書き方のまま）
  RomaMatcher.prototype.display = function () {
    const rest = this.tokens.slice(this.ti + 1);
    const cur = this._currentRest();
    const vis = t => (t === " " || t === "_") ? "\u2423" : t;   // スペースは「␣」で見せる
    return (cur ? [cur] : []).concat(rest).map(vis).join(" ");
  };

  // 次に押すキー（光らせる場所）
  RomaMatcher.prototype.nextKey = function () {
    const cur = this._currentRest();
    if (cur) return cur[0];
    const nt = this.tokens[this.ti + 1];
    return nt ? nt[0] : "";
  };

  // 前の言葉を「n」1つで終えた直後に押した「n」は、nn の2つ目として何もしない（まちがいにしない）
  RomaMatcher.isExtraN = function (prev, cur, key) {
    return !!(prev && prev.endedWithN && key === "n" && cur && cur.typed === "" && cur.ti === 0 && cur.nextKey() !== "n");
  };

  window.RomaMatcher = RomaMatcher;
  window.romaAlternatives = alternatives;
})();
