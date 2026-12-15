const keyboardLayout = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "^", "¥", "✕"],
  ["Tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "@", "[", "Enter"],
  ["Ctrl", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", ":", "]", "Enter"],
  ["Shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "_", "Shift"],
  ["Caps", "Opt", "Cmd", "英数", "Space", "かな", "Cmd", "FN"]
];

function normalizeKey(key) {
  if (key === "Control") return "Ctrl";
  if (key === "Meta") return "Cmd";
  if (key === "Alt") return "Opt";
  if (key === "CapsLock") return "Caps";
  if (key === " ") return "Space";
  if (key === "Lang2") return "英数";
  if (key === "Lang1") return "かな";
  return key.toUpperCase();
}


function createKeyboard() {
  const keyboardBox = document.getElementById("keyboardBox");
  if (!keyboardBox) return;

  keyboardBox.innerHTML = "";

  keyboardLayout.forEach((rowKeys, rowIndex) => {
    const row = document.createElement("div");
    row.className = `kb-row row-${rowIndex + 1}`;

    rowKeys.forEach((key) => {
      const keyDiv = document.createElement("div");
      keyDiv.className = "key";
      // Shiftで出る記号も並べて見せる（8→( 9→) ,→< .→>）
      const SHIFT_LABEL = { "1": "!", "2": "\"", "3": "#", "4": "$", "5": "%", "6": "&", "7": "'", "8": "(", "9": ")", ",": "<", ".": ">", "/": "?", ";": "+", ":": "*", "-": "=", "¥": "\\ |" };
      keyDiv.textContent = key === "9" ? ") 9" : SHIFT_LABEL[key] ? key + " " + SHIFT_LABEL[key] : key;   // 9だけ「) 9」の順
      keyDiv.dataset.key = key;
      keyDiv.dataset.row = rowIndex + 1;

      // テキスト中央寄せ (CSS側で定義されているが念のためスタイル追加、もしくはclassで制御)
      // keyboard.cssの.keyに対して修正を加える方が綺麗ですが、
      // ここでは動的生成時に念押しするか、keyboard.cssを修正します。
      // 今回はkeyboard.cssを修正するため、ここでのstyle操作は最小限にします。

      row.appendChild(keyDiv);
    });

    keyboardBox.appendChild(row);
  });
}

/* =========================
   上キーボード専用ハイライト
========================= */
function highlightKey(key, active) {
  // ★ 緊急修正: チェックボックスの状態を直接確認する
  const chk = document.getElementById("chk-top-press");
  // チェックボックスが存在し、かつチェックが外れていたら何もしない
  if (chk && !chk.checked) {
    // ただし、既に光っているものを消す処理(active=false)は通す必要がある
    if (active) return;
  }

  const keys = document.querySelectorAll(
    `#keyboardBox .key[data-key="${key}"]`
  );
  keys.forEach(k => {
    if (active) {
      k.classList.add("pressed");
      // ★ 強制的にインラインスタイルで色を付ける（CSS競合対策）
      k.style.setProperty("background-color", "#ffeb3b", "important");
      k.style.transition = "none";
    } else {
      k.classList.remove("pressed");
      // スタイル削除（元のガイド色などに戻る）
      k.style.removeProperty("background-color");
      k.style.removeProperty("transition");
    }
  });
}

document.addEventListener("keydown", (e) => {
  let key = normalizeKey(e.key);

  if (key === "Process") key = "/";

  if (key === "Tab") {
    e.preventDefault();
    highlightKey("Tab", true);
    return;
  }

  if (key === "/") {
    e.preventDefault();
    highlightKey("/", true);
    return;
  }

  if (key === "Backspace") {
    e.preventDefault();
    highlightKey("✕", true);
    return;
  }

  highlightKey(key, true);
});

document.addEventListener("keyup", (e) => {
  const key = normalizeKey(e.key);

  if (key === "Tab" || key === "/" || key === "Backspace") {
    highlightKey(key === "Backspace" ? "✕" : key, false);
    return;
  }

  highlightKey(key, false);
});

/* =========================
   次キーガイド (上キーボード)
========================= */
function clearHighlight() {
  const keys = document.querySelectorAll("#keyboardBox .key.active");
  keys.forEach(k => k.classList.remove("active"));
}

window.highlightNextKey = function (char) {
  clearHighlight();
  if (!char) return;

  let key = char.toUpperCase();
  if (key === " ") key = "Space";

  const keys = document.querySelectorAll(`#keyboardBox .key[data-key="${key}"]`);
  keys.forEach(k => k.classList.add("active"));
};

/* =========================
   フィンガーグループ定義（キー→担当指の対応表）
   キーボードガイド表示と、成長分析ボードの指別集計の両方で共有利用する。
========================= */
const FINGER_MAP = {
  index: ["4", "R", "F", "V", "5", "T", "G", "B", "6", "Y", "H", "N", "7", "U", "J", "M"],
  middle: ["3", "E", "D", "C", "8", "I", "K", ","],
  ring: ["2", "W", "S", "X", "9", "O", "L", "."],
  pinky: ["1", "Q", "A", "Z", "0", "P", ";", "/", "-", "^", "¥", "@", "[", ":", "]", "_", "Tab", "Shift", "Enter", "Ctrl"],
  thumb: []
};
window.FINGER_MAP = FINGER_MAP;

/* =========================
   レベルごとのガイド表示
========================= */
function applyLevelGuide(level) {
  // キーボード1 (#keyboardBox) のみのガイドを消去
  document.querySelectorAll('#keyboardBox .key').forEach(k => {
    k.classList.remove('guide-index', 'guide-middle', 'guide-ring', 'guide-pinky', 'guide-thumb');
  });

  // フィンガーグループ定義（未来キーボードの構成に完全一致させる）
  const fingers = FINGER_MAP;

  let targetGroups = [];

  // レベルごとに表示するグループを選択
  if (level === "syokyu" || level === "syokyu1") {
    targetGroups = ["index"];
  } else if (level === "syokyu2") {
    targetGroups = ["index", "middle"];
  } else if (level.startsWith("cyukyu")) {
    targetGroups = ["index", "middle", "ring"];
    const aKeys = document.querySelectorAll(`#keyboardBox .key[data-key="A"]`);
    aKeys.forEach(div => div.classList.add('guide-pinky'));
  } else if (level.startsWith("jyokyu")) {
    targetGroups = ["index", "middle", "ring", "pinky", "thumb"];
  }

  // キーボード1の対象キーに、指に応じたクラスを付与
  targetGroups.forEach(groupName => {
    const keysInGroup = fingers[groupName];
    const className = `guide-${groupName}`;

    keysInGroup.forEach(k => {
      const divs = document.querySelectorAll(`#keyboardBox .key[data-key="${k}"]`);
      divs.forEach(div => div.classList.add(className));
    });
  });
}

/* =========================
   ヒートマップ表示 (5段階 + 数値中央)
========================= */
function applyHeatmap(stats) {
  const allKeys = document.querySelectorAll("#keyboardBox .key");

  allKeys.forEach(kDiv => {
    let char = kDiv.dataset.key;
    if (char === "Space") return;

    const recordKey = char.toUpperCase();
    const data = stats[recordKey];

    // まずクラスをリセット
    kDiv.classList.remove('heatmap-level-0', 'heatmap-level-1', 'heatmap-level-2', 'heatmap-level-3', 'heatmap-level-4');

    // オーバーレイ削除
    const oldOverlay = kDiv.querySelector(".miss-overlay");
    if (oldOverlay) oldOverlay.remove();

    // スタイルリセット（JSで直接貼っていた場合のため）
    kDiv.style.backgroundColor = "";
    kDiv.style.color = "";

    if (data && data.total > 0) {
      const missRate = data.miss / data.total;

      let level = 0;
      if (missRate > 0) level = 1;
      if (missRate >= 0.2) level = 2;
      if (missRate >= 0.4) level = 3;
      if (missRate >= 0.6) level = 4;

      if (level === 0) {
        kDiv.style.backgroundColor = ""; // Reset inline style
        kDiv.classList.add('heatmap-level-0');
        kDiv.style.color = "#333"; // Default text color
      } else {
        kDiv.style.backgroundColor = ""; // Reset inline style
        kDiv.classList.add(`heatmap-level-${level}`);

        // 数値表示 (中央下)
        const overlay = document.createElement("div");
        overlay.className = "miss-overlay";
        overlay.textContent = `${Math.floor(missRate * 100)}%`;
        kDiv.appendChild(overlay);
      }
    } else {
      // No Data
      kDiv.classList.add('heatmap-level-0');
    }
  });
}

// 自動実行復活（安全策付き）
// 自動実行復活（即時実行・安全策付き）
if (document.getElementById("keyboardBox")) {
  createKeyboard();
}
