/* 日本語／English の切りかえ（Top と「あなたの成長記録」だけ）。
   ボタンを押すと localStorage の neoLang に覚えて、ページを開き直す。
   English のときは、画面に出た日本語の文を、下の表で英語に置きかえる（後から出る文も見張って置きかえる）。
   打つ言葉（ひらがな・ローマ字）と広告は置きかえない。 */
(function () {
  let lang = "ja";
  try { lang = localStorage.getItem("neoLang") === "en" ? "en" : "ja"; } catch (e) {}

  /* ---------- 切りかえボタン（上のメニューの右はし） ---------- */
  const st = document.createElement("style");
  st.textContent = `.langsw{display:inline-flex;border:1.5px solid #cbd5e1;border-radius:8px;overflow:hidden;position:absolute;right:14px;top:50%;transform:translateY(-50%);z-index:1}
@media (max-width:1239px){.langsw{right:auto;left:6px}.nav .langsw button{font-size:0;padding:5px 7px}.langsw button::after{font-size:11px}.langsw button[data-l=ja]::after{content:"JA"}.langsw button[data-l=en]::after{content:"EN"}}
.langsw button{border:0;background:#fff;color:#475569;font:700 13px/1 system-ui,sans-serif;padding:6px 10px;cursor:pointer}
.langsw button.on{background:#2563eb;color:#fff}
html[lang=en] .rbox .levels button.on .lvn::after{content:none}
html[lang=en] #viewData > .card > h2::after{content:"Show ▼"}
html[lang=en] #viewData > .card.open > h2::after{content:"Hide ▲"}`;
  document.head.appendChild(st);
  const nav = document.querySelector(".nav");
  if (nav) {
    const sw = document.createElement("span");
    sw.className = "langsw";
    sw.innerHTML = `<button type="button" data-l="ja" class="${lang === "ja" ? "on" : ""}">日本語</button><button type="button" data-l="en" class="${lang === "en" ? "on" : ""}">English</button>`;
    sw.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      b.blur();
      if (b.dataset.l === lang) return;
      try { localStorage.setItem("neoLang", b.dataset.l); } catch (e) {}
      try { if (typeof gtag === "function") gtag("event", "lang_kirikae", { lang: b.dataset.l }); } catch (e) {}
      location.reload();
    });
    nav.appendChild(sw);
  }
  if (lang !== "en") return;
  document.documentElement.lang = "en";

  /* ---------- そのまま置きかえる文 ---------- */
  const D = {
    // メニュー・題名
    "あなたの成長記録": "Your Progress", "成長記録": "Progress", "タッチタイピングのコツ！": "Touch Typing Tips", "管理人と話す": "Contact",
    "このサイトについて": "About", "新着更新情報を見る": "What's New", "プライバシーポリシー": "Privacy Policy",
    "タイピングマスターNEO 〜無職から神へ〜": "Typing Master NEO — From Jobless to God", "〜絶対に成長する！〜 タイピングマスターNEO 〜無職から神へ〜": "~ You WILL improve! ~ Typing Master NEO — From Jobless to God", "タイピングマスターNEO": "Typing Master NEO",
    "タイピング練習ゲーム（無料・登録なし）｜タイピングマスターNEO": "Typing Practice Game (free, no sign-up) | Typing Master NEO",
    "あなたの成長記録｜タイピングマスターNEO": "Your Progress | Typing Master NEO",
    // 5つのタブとTop
    "1. 腕試し": "1. Skill Test", "2. 練習": "2. Practice", "3. 成長記録": "3. Progress", "4. 記事": "4. Articles",
    "絶対に成長するタッチタイピングサイトへようこそ。どれからでも開始できます。初めての方は腕試しをどうぞ。練習結果データは収集し、分析できます。": "Welcome! Start from any section. New here? Try the skill test. Your practice results are recorded so you can analyze them.",
    "今日はまだです。": "Not yet today.", "1回やってみましょう！": "Give it one try!", "やれば、あと": "a day, and you're there in", "5分": "5 min",
    "絶対に成長するタッチタイピングサイトへようこそ。どれからでも開始できます。": "Welcome! This touch typing site will make you better, guaranteed. Start anywhere.",
    "己を知る": "Know yourself", "1分で今の自分のレベルがわかります": "Find your level in 1 minute", "開く ▶": "Open ▶",
    "修練を積む": "Train", "レベルに合った練習で、ぐんぐん成長します": "Practice at your level and improve fast",
    "奇跡の軌跡": "Your journey", "成長が図と数値で明確にわかります": "See your growth in charts and numbers",
    "成長へのtips": "Tips to improve", "知っておきたいヒントがたくさんあります": "Lots of useful hints",
    "成功は挑戦の山の頂にあります": "Success sits at the top of a mountain of attempts", "失敗など存在しません。": "There is no such thing as failure.", "失敗など存在しません": "There is no such thing as failure",
    "成功するまで挑戦するだけです": "You just keep trying until you succeed", "挑戦と失敗の繰り返し": "Trying and failing, again and again,",
    "そしてたまに訪れる成功をまとめて": "plus the occasional success —", "人生と呼びます": "together, we call that life",
    "挑戦のない成功は存在しません": "There is no success without trying", "成功は、失敗の壁の向こう側にある": "Success is on the other side of the wall of failure",
    "同じ事の繰り返しでは変化はありません。": "Doing the same thing changes nothing.", "少しずつ前進しましょう": "Move forward, little by little",
    // レベルの名前
    "初級1": "Beginner 1", "初級2": "Beginner 2", "中級": "Intermediate", "上級": "Advanced",
    "日本語 単語": "Japanese Words", "日本語 文章": "Japanese Sentences", "英語 単語": "English Words", "英語 文章": "English Sentences",
    "プログラミング": "Programming", "記号": "Symbols", "日本語": "Japanese", "英語": "English", "単語": "Words", "文章": "Sentences",
    "初級1 人差し指だけを使う": "Beginner 1: index fingers only", "初級2 人差し指と中指を使う": "Beginner 2: index + middle",
    "中級 人差し指と中指と薬指を使う（小指も少し）": "Intermediate: index, middle, ring (+ a little pinky)", "上級 すべての指を使う": "Advanced: all fingers",
    "人差し指だけを使う": "Index fingers only", "人差し指と中指を使う": "Index + middle", "人差し指と中指と薬指を使う（小指も少し）": "Index, middle, ring (+ a little pinky)", "すべての指を使う": "All fingers",
    "初級1 人差指のみ": "Beginner 1 (index)", "初級2 人中": "Beginner 2 (index + middle)", "中級 人中薬小少": "Intermediate (3 fingers +)", "上級 人中薬小": "Advanced (all fingers)",
    "人差指のみ": "Index only", "人中": "Index + middle", "人中薬小少": "3 fingers + a little pinky", "人中薬小": "All fingers",
    "初級1 人差し指だけ": "Beginner 1: index fingers", "初級2 人差し指と中指": "Beginner 2: index + middle", "中級 人差し指と中指と薬指": "Intermediate: index, middle, ring", "上級 すべての指": "Advanced: all fingers",
    "初級1 人差し指だけの結果": "Beginner 1: index fingers", "初級2 人差し指と中指の結果": "Beginner 2: index + middle",
    "中級 人差し指と中指と薬指の結果（小指も少し）": "Intermediate: 3 fingers (+ a little pinky)", "上級 すべての指の結果": "Advanced: all fingers",
    // 肩書き
    "無職": "Jobless", "お局さま": "Office Queen", "課長": "Section Chief", "部長": "Manager", "引き抜き": "Headhunted", "専務": "Senior Director",
    "社長": "President", "会長": "Chairman", "フィクサー": "Fixer", "政治家": "Politician", "都知事": "Governor", "大臣": "Minister",
    "総理": "Prime Minister", "神": "God", "正社員": "Full-timer", "大王": "Great King", "皇帝": "Emperor",
    // 漫画のせりふと音
    "あなた、見込みあるわね。": "You've got potential.", "今日からあなたが": "From today, YOU are", "お局よ！": "the Office Queen!",
    "な、なにぃ！？": "W-what?!", "課長の席を用意します！": "We'll make you Section Chief!", "ま、待ってくれ！": "W-wait!", "部長でどうだ！！": "How about Manager?!",
    "取引先の者です！": "I'm from a client company!", "うちに来てください！！": "Come work for us!!", "その腕を見込んで": "With skills like that,",
    "専務に迎えたい！！": "be our Senior Director!!", "こ、この指は…": "Th-these fingers…", "社長になってくれ！！": "Be our President!!",
    "社長では足りん…": "President isn't enough…", "会長の椅子を！！": "Take the Chairman's seat!!", "表ではなく…": "Not in the open…",
    "裏からこの国を": "but from the shadows —", "動かさないか？": "will you run this country?", "先生！ぜひ": "Sir! Please",
    "出馬してください！！": "run for office!!", "都民があなたを": "Tokyo is", "待っている…！": "waiting for you…!", "都知事に！！": "Be our Governor!!",
    "国が動いた…！": "The nation has spoken…!", "大臣に任命する！！": "You are now Minister!!", "総理……！": "Prime Minister……!",
    "この国をたのむ！！": "The country is in your hands!!", "か、神………！！！": "G-God………!!!",
    "ああっ…": "Oh no…", "話はなかったことに…": "Forget the offer…", "…ちょっと": "…Let me", "考えさせてください": "think about it",
    "あれ…？": "Huh…?", "さっきの勢いは…？": "Where did that speed go…?",
    "ギロッ": "GLARE", "ザワッ": "STIR", "ドドド": "RUMBLE", "グイッ": "YANK", "ゴゴゴ": "MENACE", "ズズズ": "RUMBLE", "ニヤリ": "SMIRK",
    "ワァァ": "CHEERS", "ズオォ": "WHOOSH", "ドォン": "BOOM", "カッ": "FLASH", "ガクッ": "SLUMP",
    // 練習（ゲーム）
    "使う指を決めて練習する": "Practice by fingers", "または": "or", "使う単語を決めて練習する": "Practice by word type", "⚙ 設定": "⚙ Settings",
    "キーガイドの色": "Key guide color", "キーボード背景の色": "Keyboard colors", "音声": "Sound", "漫画": "Manga",
    "キーガイドの色とは：": "Key guide:\u00a0", "次に押すキーは": "next key = ", "赤い枠": "red frame",
    "、押しているキーは": ", pressed key = ", "黄色": "yellow", "に光ります": "",
    "ライフとは：": "Lives:\u00a0", "♥は時間切れをしてもいい回数 ♥が尽きたら終了。♥を押すと変更できます": "♥ = timeouts allowed. Game over at 0. Click ♥ to change.",
    "「神」になるときに必要な速さ（1分間に打つかな文字の数）。無職のときはこの6割から始まります": "Speed needed to become “God” (kana per minute). As “Jobless” you start at 60% of it.",
    "1問の速さ": "Speed per word", "文字/分": "/min", "ゲーム全体の制限時間。∞＝神になるか♥が尽きるまで": "Time limit for the whole game. ∞ = until God or out of ♥",
    "制限時間": "Time limit", "1分": "1 min", "秒": "sec", "分": "min",
    "使う指を選び、": "Pick fingers & ", "設定": "Settings", "でいろいろ変更できます": ": change options", "で結果を確認できます": "\u00a0shows your results", "を確認したら→": " →", "使う単語を決め、": "Pick words & ",
    "で開始→": "→", "スペースキーを押すと開始": "Press Space to start", "→結果は": "→ Results: ", "へ": "",
    "レベル選択": "Choose level", "同じ設定でもう一度": "Play again", "（スペースキー）": "(Space)", "𝕏 でポスト": "Post on 𝕏",
    "「神」": "“God”", "神まで": "Time to God:", "まで行きました": "", "最速タイム更新！": "New best time!", "はじめてのクリア！": "First clear!",
    "自己ベスト更新！": "New personal best!", "速さ": "Speed", "キー/秒": "keys/sec", "正確さ": "Accuracy", "最大連続": "Best streak",
    "語": "words", "時間切れ": "Timeouts", "回": "", "回分": " plays", "%": "%",
    "まずは1つ、ゆっくりでいいので最後まで打ってみよう。": "First, try typing one word all the way through — slowly is fine.",
    "正確に打てています。あとは少しずつ速く。": "You're accurate. Now speed up little by little.",
    "いい調子。連続を切らさないのが、肩書きアップのコツ。": "Nice! Keep your streak going to get promoted.",
    "で詳細なデータが見れます": "has detailed data", "数字＝まちがえた回数 / 打った回数 色＝まちがえた回数：": "Numbers = misses / times typed. Color = misses:",
    "3回以上": "3+", "数字＝まちがえた回数 / 打った回数 まちがえたキーはありません！": "Numbers = misses / times typed. No missed keys!",
    "ふつうにもどす": "back to normal",
    "初心者": "Beginner", "やや慣れてる人": "Getting there", "普通レベル": "Average", "速い人": "Fast", "達人": "Expert", "正確な人": "Accurate",
    // 腕試し
    "12問出題されます": "12 questions", "手元を見ずに、指定された使う指でタイピングしてください": "Don't look at your hands. Type with the fingers shown.",
    "あなたは": "Recommended start:", "から始めるのがオススメです": "", "全部できました。上級で速さをきたえましょう": "You cleared them all! Build your speed at Advanced.",
    "スピード": "Speed", "正解率": "Accuracy", "できた": "Passed", "ここから": "Start here", "これから": "Not yet", "もう一度、腕試しをする": "Take the test again",
    "/ 12問": "/ 12", "タイピングしてください": "",
    "左右の人差し指だけで": "Type with both index fingers only", "左右の人差し指と中指で": "Type with index and middle fingers",
    "左右の人差し指と中指と薬指で": "Type with index, middle and ring fingers", "小指は「A」だけ使います": "Use the pinky only for “A”",
    "左右のすべての指で": "Type with all fingers",
    "人差し指だけ": "index fingers only", "人差し指と中指": "index + middle", "人差し指と中指と薬指": "index + middle + ring", "すべての指": "all fingers",
    // 本文（Topの下）
    "【重要性】1. なぜ今、タッチタイピングを身につけるのか": "[Why] 1. Why learn touch typing now?",
    "【メリット】2. タッチタイピングを習得する3つのメリット": "[Benefits] 2. Three benefits of touch typing",
    "【コンセプト】3. 当サイト「タイピングマスターNEO」が目指すもの": "[Concept] 3. What Typing Master NEO aims for", "当サイト「タイピングマスターNEO」が目指すもの": "What Typing Master NEO aims for",
    "音声認識技術やAIの進歩により、キーボードを使わなくても、文章の作成や情報の検索ができる時代になりました。": "Thanks to voice recognition and AI, you can now write and search without a keyboard.",
    "しかし、文章の細かな修正、プログラミング、表計算、ショートカットキーによる操作、声を出せない環境での作業など、": "But for fine edits, programming, spreadsheets, shortcut keys, and places where you can't speak, ",
    "キーボードが適している場面は依然として数多くあります": "the keyboard is still the better tool in many situations",
    "タッチタイピング（ブラインドタッチ）とは、": "Touch typing means ", "キーボードを見ずに文字を入力する技術": "typing without looking at the keyboard",
    "です。": ".", "キーの位置と指の動きを覚える": "Learning key positions and finger movements",
    "ことで、文字入力やキーボード操作をスムーズに行い、": " makes typing and keyboard work smooth, so it's easier to ",
    "本来の作業に集中": "focus on your real work", "しやすくなります": "",
    "音声入力とキーボード入力は、どちらか一方を選ぶものではありません。それぞれの長所を生かし、": "Voice input and keyboard input aren't either-or. Use the strengths of each — ",
    "目的や状況に応じて使い分けることが大切です": "what matters is choosing the right one for the goal and situation",
    "タッチタイピングを身につけることは、デジタル機器をより自由に、効率よく使いこなすための": "Learning touch typing is about ",
    "選択肢を増やすこと": "having more options", "でもあります。": " for using digital devices freely and efficiently.",
    "① 入力ミスに気づきやすくなる": "① You notice typos sooner", "手元を見ながら打った後、画面を見たらめちゃくちゃだった": "Ever looked up from your hands to find the screen full of garbage",
    "ことはありませんか？": "?", "タッチタイピングができると画面を見ながら入力できるため、": "With touch typing you watch the screen as you type, so ",
    "打ち間違いに気づき、その場で修正しやすくなります": "you spot mistakes and fix them right away",
    "。正確な指の動きを身につけることで、入力の正確性の向上も期待できます。": ". Precise finger movement also makes you more accurate.",
    "② 文字入力の効率が向上する": "② You type more efficiently", "キーを探す時間が減り、": "Less time hunting for keys means ",
    "考えたことをスムーズに文字にできる": "your thoughts flow straight into text", "ようになります。日常的に文字を入力する人ほど、時間短縮の恩恵を受けられます。": ". The more you type, the more time you save.",
    "③ 本来の作業に集中できる": "③ You can focus on your real work", "文字入力に意識を取られることが少なくなり、": "Typing takes less of your attention, so ",
    "文章の構成や内容、考えていることに集中しやすくなります": "you can focus on structure, content and ideas",
    "。また、キーボードと画面の間で視線を移動させる回数も減らせます。": ". Your eyes also move less between keyboard and screen.",
    "練習サイトは無数にあります。しかし、お遊びで終わってしまうものも少なくありません。": "There are countless practice sites, but many end up as just games.",
    "このサイトは": "This site was built with ", "「絶対にできるようになる」": "“you WILL learn it”", "を意識して作りました。": " in mind.",
    "時間は有限です。": "Time is limited.", "「できるだけ早くできるようになって、卒業してほしい」": "“Learn it as fast as you can — and graduate.”",
    "そのために、何をどう練習するか。どうすれば続くのか。どうすれば日々の成長を実感できるか。それを考えて作りました。": "So we thought hard about what and how to practice, how to keep going, and how to feel your daily progress.",
    "目的を持つ": "Have a goal", "：何のために、いつまでに身につけたいかを決める。": ": decide why, and by when, you want to learn it.",
    "データを確認しながら練習する": "Practice with data", "：どこをどう間違えているか知る。間違わない打ち方を身につける。": ": know where and how you miss, and learn to type without missing.",
    "成長を実感する": "Feel your growth", "：楽しめる。すると、続く。数値で変化を認知する。": ": it's fun, so you keep going. See the change in numbers.",
    "分析しながら練習が続く": "Keep practicing with analysis", "：だから、絶対にできるようになる。どんどんよくなる。だから続く、成長する。": ": so you WILL learn it. You keep getting better, so you keep going and growing.",
    "これが、このサイトのコンセプトです。": "That is the concept of this site.", "タイピングの習得は目的ではなく、": "Learning to type is not the goal — it's ",
    "仕事や学習、創作をより快適に行うための手段です": "a means to make work, study and creation easier", "。あなたが": ". Our aim is for you to ",
    "自分のやりたいことに、より多くの時間と意識を使えるようになること": "spend more time and attention on what you really want to do",
    "を目指しています。": ".", "。": ".", "、": ", ", "「タッチタイピングのコツ！」の記事を見る": "Read the “Touch Typing Tips” articles",
    // 成長記録
    "最高到達点": "Best rank", "指を決めて練習した結果": "Finger practice", "単語を決めて練習した結果": "Word practice",
    "ずれ表で確認する": "See typing trace", "ずれ表で確認中": "Viewing typing trace", "打った結果": "What you typed", "総括": "Review",
    "まとめで確認する": "See summary", "キーボードで確認する": "See keyboard", "データで確認する": "See data",
    "まとめで確認中": "Viewing summary", "キーボードで確認中": "Viewing keyboard", "データで確認中": "Viewing data",
    "どれだけ伸びたか": "how much you improved", "1回目の記録": "first record", "最新": "Latest", "最新は": "Latest:", "今日は": "Today:", "回": "×", "今のペース（1日": "At your pace (", "）なら あと": "/day):\u00a0", "挑戦しました！": "Done!", "これだけ挑戦しました！": "That's how much you practiced!", "今日はこれだけ挑戦しました！": "Today you practiced:", "合計": "Total", "通算では": "In total", "挑戦時間は": "Practice time:", "継続日数は": "Days practiced:", "になりました！": "!", "です！": "\u00a0left!", "基本習得": "Basic mastery", "平均達成時間（10時間）到達まで あと": "To the 10 h average:\u00a0", "中級者": "Intermediate", "いちばん上のレベルです": "You are at the top level", "今は": "Now:", "今のあなたは": "You are now:", "あと": "need", "の結果を表示しています": "is shown", "苦手なキーをなくすコツ #1 を読む ▶": "Tip #1 to fix weak keys ▶", "苦手なキー": "Weak keys",
    "まちがえた割合が高い順": "highest miss rate first", "まちがいが多い順": "most misses first", "なし": "none",
    "何回打って、何回まちがえたか": "Typed vs. missed", "全キー": "All keys", "まちがい": "missed", "まちがえたキーはありません": "No missed keys",
    "2回以上の記録で出ます": "Shown after 2+ plays", "次の練習から出ます": "Shown from your next practice",
    "スピード（キー/秒）": "Speed (keys/sec)", "正解率（%）": "Accuracy (%)", "練習をする": "Practice",
    "まちがえた回数：": "Misses:", "間違いが多いキーは色が濃くなっています": "Keys you miss more are darker", "10回以上": "10+",
    "まちがえた割合：": "Miss rate:", "30%以上": "30%+", "キーを押すと、そのキーのくわしい数が出ます。": "Click a key to see its details.",
    "通算": "All", "個別": "Each", "1回目から": "From #1,", "秒ずつ": "sec each", "順に再生 ▶": "Play ▶", "■ 止める": "■ Stop", "を表示": "",
    "まだまだ": "Low", "よい": "Good", "月": "/", "日": "",
    "速さはどう変わったか": "How your speed changed", "正確さはどう変わったか": "How your accuracy changed",
    "何ができるようになってきたか": "What you've improved", "何ができないか": "What you can't do yet",
    "苦手なキーの順位（まちがえた割合が高い順）": "Weak keys (highest miss rate first)", "まちがえた割合はどう変わったか": "How your miss rate changed",
    "まちがえやすい組み合わせ": "Common mix-ups", "遊ぶと、ここに「まちがいが多いキー」が出てきます。": "Play, and the keys you miss most will show here.",
    "前回は、時間切れで終わりました。まずは「間に合う速さ」で、まちがえずに打つことから。": "Last time you ran out of time. First, type without misses at a speed you can keep up.",
    "2回以上遊ぶと、ここに「できるようになったこと」が出てきます。": "Play 2+ times to see what you've improved.",
    "速さが": "Speed:", "キー/秒 に上がった": "keys/sec — up!", "正確さが": "Accuracy:", "% に上がった": "% — up!", "のまちがいが": "misses:",
    "まで行った": "", "神まで行った回数": "Times you reached God:",
    "まだ大きな変化はありません。続けると、ここに出てきます。": "No big changes yet. Keep going and they'll show up here.",
    "はじめたばかり": "Just started", "ふつうの社会人": "Average worker", "ふつう": "Average", "正確": "Accurate", "とても正確": "Very accurate",
    "2回以上遊ぶと、グラフが出ます。": "Play 2+ times to see a graph.", "1回目": "#1", "いまのあなたは": "You are now about", "くらい": "",
    "記録についての注意点": "About your records", "記録は、": "Records are saved ", "このパソコンのブラウザの中だけ": "only in this browser on this computer",
    "に保存されます。サーバーには送っていません。": ". Nothing is sent to a server.", "ブラウザの「": "If you use the browser's “",
    "閲覧履歴データを削除": "Clear browsing data", "」をすると、記録も消えます。消えた記録はもどせません。": "”, your records are deleted too and can't be recovered.",
    "では、7日以上このサイトを開かないと、記録が消えることがあります。": " may delete records if you don't open this site for 7+ days.",
    "別のパソコン・別のブラウザ・シークレットウィンドウで遊んだ記録は、別々になります。": "Records from other computers, browsers or private windows are kept separately.",
    "保存できるのは、": "You can save ", "だいたい2,000回分": "about 2,000 plays", "までです（1日10回なら約半年）。": " (about half a year at 10 a day).",
    "いっぱいになると、それより新しい記録は保存されません。": "When full, newer records are not saved.", "大事な記録は、下の「": "To keep important records, use “",
    "記録をファイルに保存": "Save records to file", "」で、パソコンにファイルとして取っておけます。": "” below to keep them as a file.",
    "消えてしまったときは「": "If they're lost, use “", "ファイルから記録を戻す": "Restore records from file", "」でもどせます。": "” to bring them back.",
    "くわしい数は、これから遊んだ分から記録されます（この機能を入れる前の記録には入っていません）。": "Detailed counts are recorded from now on (older records don't have them).",
    "順位": "Rank", "キー": "Key", "出た": "Appeared", "1回で打てた": "First try", "まちがえてから打てた": "After a miss", "打てなかった": "Missed",
    "まちがえた割合": "Miss rate", "よくまちがえる相手": "Often confused with", "上位10個だけ見る": "Show top 10 only",
    "「Y→U」は、Y を打つ番に U を押してしまった回数です。": "“Y→U” = times you pressed U when Y was next.", "この2つで練習する": "Practice these 2",
    "まちがえて押したキーは、まだありません。": "No wrong keys pressed yet.", "の記録は、まだありません。": " has no records yet.",
    "まちがえた回数の合計（くわしい数は、これから遊んだ分から記録されます）": "Total misses (detailed counts are recorded from now on)",
    "もどす記録はありませんでした（すべて、もう入っています）。": "Nothing to restore (all records are already here).",
    "このファイルは読みこめませんでした。「記録をファイルに保存」で作ったファイルを選んでください。": "Couldn't read this file. Choose a file made with “Save records to file”.",
    "／ 1回で打てた": "/ First try", "／ まちがえてから打てた": "/ After a miss", "／ 打てなかった": "/ Missed",
    // 属性（title など）
    "押すとライフをへらせます（1〜3）": "Click to lower lives (1–3)", "のこり時間": "Time left", "次に押すキーに赤い枠を出す": "Show a red frame on the next key",
    "使う指ごとにキーに色をつける": "Color keys by finger", "押すと 3→2→1→3 と変わります": "Click: 3→2→1→3",
    "押すと、通算と個別結果が入れかわります": "Click to switch between total and each play", "1回を何秒ずつ見るか": "Seconds per play"
  };

  /* ---------- 数字が入る文 ---------- */
  const T = s => { s = s.trim(); const r = tr(s); return r == null ? s : r; };
  const W = s => s.replace(/\s*キー\/秒/g, " keys/sec").replace(/\s*文字\/分/g, " chars/min").replace(/[^\x00-\x7F、・（）：]+/g, m => T(m)).replace(/、/g, ", ").replace(/・/g, " · ").replace(/（/g, " (").replace(/）/g, ")").replace(/：/g, ": ");
  const R = [
    [/^(\d+)分(\d+(?:\.\d+)?)秒$/, (m, a, b) => `${a}m ${b}s`],
    [/^(\d+(?:\.\d+)?)秒$/, (m, a) => `${a}s`],
    [/^あなたは (\d+)文字\/分(?:・(.+?))? で$/, (m, a, b) => `At ${a} chars/min${b ? " · " + T(b) : ""} you reached`],
    [/^「(.+)」$/, (m, a) => `“${T(a)}”`],
    [/^(.+)に…$/, (m, a) => `Back to ${T(a)}…`],
    [/^(.+?)(!+)$/, (m, a, b) => tr(a) == null ? null : T(a) + b],
    [/^（前回の最速：(.+)）$/, (m, a) => `(previous best: ${T(a)})`],
    [/^最速タイム：(.+)$/, (m, a) => `Best time: ${T(a)}`],
    [/^（打てた言葉：(\d+)こ）$/, (m, a) => `(words typed: ${a})`],
    [/^自己ベスト：「(.+)」$/, (m, a) => `Personal best: “${T(a)}”`],
    [/^「(.+)」だけ、まちがいが多いです（(\d+)回）。このキーの指を確かめよう。$/, (m, a, b) => `Most misses are on “${a}” (${b}). Check which finger to use.`],
    [/^「(.+)」でよくまちがえています。速さより、まず正確に。$/, (m, a) => `You often miss “${a}”. Accuracy first, then speed.`],
    [/^練習中：「(.+)」をまちがえやすい言葉だけ（(\d+)語）$/, (m, a, b) => `Practicing only words with “${a.split("」と「").join("” and “")}” (${b} words)`],
    [/^使う指「(.+)」$/, (m, a) => `Fingers: “${T(a)}”`],
    [/^使う単語「(.+)」$/, (m, a) => `Words: “${T(a)}”`],
    [/^(.+?)：(ON|OFF)$/, (m, a, b) => tr(a) == null ? null : `${T(a)}: ${b}`],
    [/^ライフ：(.*)$/, (m, a) => `Lives: ${a}`],
    [/^今日は 「(.+)」で$/, (m, a) => `Today on ${T(a)}:`],
    [/^(\d+)時間(?:(\d+)分)?$/, (m, a, b) => `${a} h${b ? " " + b + " min" : ""}`],
    [/^(\d+)分$/, (m, a) => `${a} min`],
    [/^(\d+)秒$/, (m, a) => `${a} s`],
    [/^(\d+)分(\d+)秒$/, (m, a, b) => `${a} min ${b} s`],
    [/^(\d+)日$/, (m, a) => `${a} day${a === "1" ? "" : "s"}`],
    [/^で (\d+)回$/, (m, a) => `× ${a}`],
    [/^で$/, () => "\u00a0"],
    [/^（約(\d+)か月）$/, (m, a) => ` (about ${a} months)`],
    [/^通算 (\d+)日・$/, (m, a) => `${a} day${a === "1" ? "" : "s"} · `],
    [/^(.+)（(\d+)時間）(?:達成)?まで あと$/, (m, a, b) => tr(a) == null ? null : `To ${T(a)} (${b} h):\u00a0`],
    [/^上級（50時間）達成！$/, () => "Advanced (50 h) achieved!"],
    [/^「(.+)」で (\d+)回$/, (m, a, b) => `${T(a)}: ${b}`],
    [/^通算 (\d+)日 挑戦しました！$/, (m, a) => `${a} day${a === "1" ? "" : "s"} in total!`],
    [/^(\d+)回 ／ 通算 (\d+)日 挑戦しました！$/, (m, b, c) => `${b} play${b === "1" ? "" : "s"} · ${c} day${c === "1" ? "" : "s"} in total!`],
    [/^前回の腕試し（(.+?)）：(.+?)から (.+?)キー\/秒 正解率 (\d+)%$/, (m, a, b, c, d) => `Last test (${a}): start at ${T(b)} · ${c} keys/sec · accuracy ${d}%`],
    [/^(.+)を練習する$/, (m, a) => `Practice ${T(a)}`],
    [/^(\d+)問目$/, (m, a) => `Question ${a}`],
    [/^(.+)を使う$/, (m, a) => tr(a) == null ? null : `Use ${T(a)}`],
    [/^まちがい (\d+)$/, (m, a) => `Misses ${a}`],
    [/^(\d+(?:\.\d+)?)キー\/秒$/, (m, a) => `${a} keys/sec`],
    [/^最近(\d+)回で、まちがえたキーはありません。すばらしい！$/, (m, a) => `No missed keys in the last ${a}. Great!`],
    [/^最近(\d+)回で$/, (m, a) => `In the last ${a},`],
    [/^まちがえています（1回あたり (.+)回）$/, (m, a) => `misses (${a} per play)`],
    [/^回に減った(.*)$/, (m, a) => `— down!${a ? " No more misses!" : ""}`],
    [/^(\d+)回目で、はじめて$/, (m, a) => `On play #${a}, you first reached`],
    [/^最初の(\d+)回と、最近の(\d+)回をくらべました。$/, (m, a, b) => `Compared your first ${a} plays with your last ${b}.`],
    [/^最初の(\d+)回の平均$/, (m, a) => `Avg of first ${a}:`],
    [/^(.*?)→ 最近の(\d+)回の平均$/, (m, a, b) => `${W(a)} → avg of last ${b}:`],
    [/^点線は一般的な目安です（(.+)）$/, (m, a) => `Dotted lines are typical benchmarks (${W(a)})`],
    [/^(.+?)（(.+)）$/, (m, a, b) => tr(a) == null ? null : `${T(a)} (${W(b)})`],
    [/^(.+)より手前$/, (m, a) => `Below ${T(a)}`],
    [/^(\d+)月(\d+)日 (\d+:\d+)$/, (m, a, b, c) => `${a}/${b} ${c}`],
    [/^(\d+)回目$/, (m, a) => `#${a}`],
    [/^(\d+)回目：(.+)$/, (m, a, b) => `#${a}: ${W(b)}`],
    [/^(\d+)回$/, (m, a) => `${a}×`],
    [/^(\d+)回中$/, (m, a) => `${a} typed,`],
    [/^「(.+)」まで あと$/, (m, a) => `To “${T(a)}”:\u00a0`],
    [/^「(.+)」まで$/, (m, a) => `To “${T(a)}”:`],
    [/^(.+?) ?の練習結果 ?まとめ$/, (m, a) => `${T(a)} — practice summary`],
    [/^(.+)の練習 (.+)$/, (m, a, b) => tr(a) == null ? null : `${T(a)} — ${T(b)}`],
    [/^最近(\d+)回・(.+)$/, (m, a, b) => `Last ${a} · ${T(b)}`],
    [/^「(.+)」の練習の記録は、まだありません$/, (m, a) => `No “${T(a)}” practice records yet`],
    [/^(.+) (\d+)回$/, (m, a, b) => `${a} ${b}×`],
    [/^通算（(\d+)回分）$/, (m, a) => `Total (${a} plays)`],
    [/^(.+?)：くわしい数は、これから遊んだ分から記録されます。$/, (m, a) => `${W(a)}: detailed counts are recorded from now on.`],
    [/^(.+?)：このキーを打つ番はありませんでした。$/, (m, a) => `${W(a)}: this key never came up.`],
    [/^(.+?)：出た$/, (m, a) => `${W(a)}: appeared`],
    [/^% まちがえて押したキー：(.*)$/, (m, a) => `% Wrong keys pressed: ${W(a)}`],
    [/^まだ(\d+)回分なので、目安です（10回分くらいたまると、はっきりします）。$/, (m, a) => `Only ${a} play${a === "1" ? "" : "s"} so far — a rough guide (clearer after about 10).`],
    [/^(\d+)回分の合計$/, (m, a) => `Total of ${a} plays`],
    [/^%（(\d+)キー中 (\d+)） 打てなかった$/, (m, a, b) => `% (${b} of ${a} keys) Missed`],
    [/^すべて見る（(\d+)個）$/, (m, a) => `Show all (${a})`],
    [/^(\d+)回分の記録を、ファイルに保存しました（「ダウンロード」フォルダ）。$/, (m, a) => `Saved ${a} plays to a file (Downloads folder).`],
    [/^(\d+)回分の記録をもどしました。$/, (m, a) => `Restored ${a} plays.`],
    [/^(.+)：(\d+)回目 (.+)、最新 (.+)$/, (m, a, b, c, d) => `${T(a)}: #${b} ${c}, latest ${d}`]
  ];
  function tr(s) {
    if (Object.prototype.hasOwnProperty.call(D, s)) return D[s];
    for (const [re, f] of R) { const m = s.match(re); if (m) { const r = f(...m); if (r != null) return r; } }
    return null;
  }
  const JP = /[ぁ-んァ-ヶ一-龠々ー〜「」、。！？（）]/;
  const SKIP = "script,style,.side-ad,[data-koukoku],.ninja-box,#hira,#roma,#ude .hi,#ude .ro,.langsw";
  function doText(n) {
    const v = n.nodeValue;
    if (!v || !JP.test(v)) return;
    const p = n.parentElement;
    if (!p || p.closest(SKIP)) return;
    const s = v.replace(/[\s　]+/g, " ").trim();
    const r = p.closest("#info") && s === "キー/秒" ? "k/s" : p.closest("#info") && s === "まちがい" ? "Misses" : tr(s);   // キーボードで確認の下の行は、せまいので短く
    if (r == null) return;
    const lead = /^[\s　]/.test(v) ? " " : "", tail = /[\s　]$/.test(v) ? " " : "";
    n.nodeValue = lead + r + tail;
  }
  function doEl(el) {
    if (el.closest && el.closest(SKIP)) return;
    ["title", "aria-label", "placeholder"].forEach(k => {
      const v = el.getAttribute && el.getAttribute(k);
      if (v && JP.test(v)) { const r = tr(v.replace(/\s+/g, " ").trim()); if (r != null) el.setAttribute(k, r); }
    });
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    doEl(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = w.nextNode())) n.nodeType === 3 ? doText(n) : doEl(n);
  }
  const t = tr(document.title.trim()); if (t) document.title = t;
  walk(document.body);
  new MutationObserver(ms => ms.forEach(m => {
    if (m.type === "characterData") doText(m.target);
    else if (m.type === "attributes") doEl(m.target);
    else m.addedNodes.forEach(walk);
  })).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["title", "aria-label", "placeholder"] });
})();
