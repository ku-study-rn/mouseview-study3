// =====================================================================
// Study 3：自由観察課題（MouseView.js）
//   1試行 = 中央の＋にマウスを合わせる → 2枚の画像を左右に10秒（周辺は覆い・ぼかし）→ 1秒の空白
//   本試行 60 = 低カロリー・高カロリー・中性 各10ペア×2（左右を入れ替えて2回）
//   うち12試行で「この画像は左右どちらにあったか」を質問（関与の確認）
//   最後に 性別・年齢・居住形態・空腹感・ToES（20項目）
// =====================================================================

// ---------- 刺激 ----------
// 食品ペア：A = 食品（例 low1.png）、B = Study 1・2 で対にした物体（low1_1.png）
// 中性ペア：A = 物体A（neu1.png）、B = 物体B（neu1_1.png）
const PAIRS = {
  low: [1, 2, 3, 4, 8, 9, 11, 12, 13, 14],
  high: [1, 3, 6, 7, 8, 9, 10, 11, 12, 15],
  neutral: [1, 2, 3, 7, 8, 9, 10, 11, 12, 14],
  practice: [4, 5, 6],
};
const PREFIX = { low: "low", high: "high", neutral: "neu", practice: "neu" };
const img = (name) => `stimuli/${name}.png`;

// ---------- 参加者ID（最後の画面に表示し、Yahoo の回答との照合にも使う。jsPsych を作る前に決めておく） ----------
function randomCode(n) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 紛らわしい文字（I, O, 0, 1）を除く
  let s = "";
  const buf = new Uint32Array(n);
  window.crypto.getRandomValues(buf);
  for (let i = 0; i < n; i++) s += chars[buf[i] % chars.length];
  return s;
}
const SUBJECT_ID = randomCode(10);

const completionHTML = (extra) =>
  `<div class="done"><p>これで終了です。ご協力ありがとうございました。</p>
   <p>Yahoo!クラウドソーシングの画面に、次の2つを入力してください。</p>
   <div class="codes">
     <div><p>コード（英数字10桁）</p><p class="code id">${SUBJECT_ID}</p></div>
     <div><p>4桁の数字</p><p class="code">${CONFIG.CHECK_NUMBER}</p></div>
   </div>${extra || ""}</div>`;

// ---------- jsPsych の準備（DataPipe 拡張でデータを保存） ----------
const jsPsych = initJsPsych({
  extensions: [{
    type: jsPsychExtensionPipe,
    params: {
      experiment_id: CONFIG.DATAPIPE_ID,
      filename: () => `${PILOT ? "PILOT_" : ""}${SUBJECT_ID}.json`,
      format: "json",
      stream: CONFIG.STREAM,
      enabled: !TEST,
      wait_message: "<p>データを保存しています。このページを閉じないでください。</p>",
      done_message: completionHTML(""),
      on_save: (result) => {
        if (!result.ok) {
          setTimeout(() => {
            document.body.innerHTML = completionHTML(
              "<p class='warn'>※データの送信に時間がかかっています。上の2つを入力して終了してください。</p>");
          }, 100);
        }
      },
    },
  }],
  on_finish: () => {
    if (SURVEY_ONLY) {
      document.body.innerHTML = completionHTML("<p class='warn'>（確認用ページ：データは保存・送信していません）</p>");
      return;
    }
    if (TEST) {
      jsPsych.data.get().localSave("json", `TEST_${SUBJECT_ID}.json`);
      document.body.innerHTML = completionHTML("<p class='warn'>（テストモード：データをダウンロードしました）</p>");
    }
  },
});

jsPsych.data.addProperties({
  subject_id: SUBJECT_ID,
  test: TEST, pilot: PILOT, short: SHORT,
  user_agent: navigator.userAgent,
  screen_w: window.screen.width, screen_h: window.screen.height,
  dpr: window.devicePixelRatio,
});

document.documentElement.style.setProperty("--bg", CONFIG.BG_COLOR);
document.documentElement.style.setProperty("--gap", `${CONFIG.GAP_VW}vw`);
document.documentElement.style.setProperty("--img-w", `min(${CONFIG.IMG_VW}vw, ${CONFIG.IMG_MAX_PX}px)`);

// ---------- 試行リストを作る ----------
function buildMainTrials() {
  // すべてのペア（低カロリー・高カロリー・中性）を、A を左にした試行と右にした試行の2回ずつ出す（計60試行）。
  // 同じペアの2回は前半ブロックと後半ブロックに1回ずつ振り分け（どちらの向きが前半かはペアごとに無作為）、
  // 各ブロックの中で順番を無作為にする。同じペアが続けて出ることはない。
  const b1 = [], b2 = [];
  for (const cat of ["low", "high", "neutral"]) {
    for (const n of PAIRS[cat]) {
      const base = { cat, pair: `${PREFIX[cat]}${n}`, a: `${PREFIX[cat]}${n}`, b: `${PREFIX[cat]}${n}_1` };
      const first = Math.random() < 0.5 ? "left" : "right";
      b1.push({ ...base, a_side: first });
      b2.push({ ...base, a_side: first === "left" ? "right" : "left" });
    }
  }
  // 質問する試行を選ぶ（各カテゴリで、A を聞く試行と B を聞く試行を半分ずつ。前半・後半にもほぼ半分ずつ）
  const all = b1.concat(b2);
  for (const cat of ["low", "high", "neutral"]) {
    const idx = all.map((t, i) => (t.cat === cat ? i : -1)).filter((i) => i >= 0);
    const pick = jsPsych.randomization.sampleWithoutReplacement(idx, CONFIG.CATCH[cat]);
    pick.forEach((i, k) => { all[i].ask = k % 2 === 0 ? "a" : "b"; });
  }
  let list = jsPsych.randomization.shuffle(b1).concat(jsPsych.randomization.shuffle(b2));
  // 前半の最後と後半の最初が同じペアなら、後半の中で入れ替える
  const h = b1.length;
  if (list[h - 1].pair === list[h].pair) { const j = h + 1 + Math.floor(Math.random() * (list.length - h - 1)); [list[h], list[j]] = [list[j], list[h]]; }
  if (SHORT) {
    list = list.slice(0, 6);
    if (!list.some((t) => t.ask)) list[1].ask = "a";
  }
  list.forEach((t, i) => { t.trial_no = i + 1; t.block = i < Math.ceil(list.length / 2) ? 1 : 2; });
  return list;
}

function buildPracticeTrials() {
  return PAIRS.practice.map((n, i) => ({
    cat: "practice", pair: `neu${n}`, a: `neu${n}`, b: `neu${n}_1`,
    a_side: i % 2 === 0 ? "left" : "right", ask: i < 2 ? "a" : "b", // 正解は 左・右・右
    trial_no: i + 1, block: 0,
  }));
}

// 1試行ぶんの timeline（注視点 → MouseView 開始 → 画像 → MouseView 停止 → 空白 →（質問））
function trialTimeline(t, practice) {
  const left = t.a_side === "left" ? t.a : t.b;
  const right = t.a_side === "left" ? t.b : t.a;
  const common = { trial_no: t.trial_no, block: t.block, cat: t.cat, pair: t.pair, a: t.a, b: t.b,
                   a_side: t.a_side, left_img: left, right_img: right, practice };
  const tl = [
    { type: jsPsychMouseFix, radius: CONFIG.FIX_RADIUS, hold_ms: CONFIG.FIX_HOLD_MS,
      message: "中央の ＋ にマウスを合わせると始まります", data: { ...common, phase: "fixation" } },
    { type: jsPsychMouseviewStart, aperture_size: CONFIG.APERTURE, aperture_mode: CONFIG.APERTURE_MODE, overlay_colour: CONFIG.OVERLAY_COLOUR, overlay_alpha: CONFIG.OVERLAY_ALPHA,
      overlay_gaussian: CONFIG.OVERLAY_BLUR, blur_unsupported: "fail",
      unsupported_message: "<p>お使いのブラウザではこの課題を表示できません。最新の Chrome、Edge、Firefox のいずれかでもう一度お試しください。</p>",
      data: { ...common, phase: "mv_start" } },
    { type: jsPsychImagePair, left: img(left), right: img(right), duration: CONFIG.STIM_MS,
      data: { ...common, phase: "stim" } },
    { type: jsPsychMouseviewStop, data: { ...common, phase: "mv_stop" } },
    { type: jsPsychHtmlKeyboardResponse, stimulus: "", choices: "NO_KEYS", trial_duration: CONFIG.BLANK_MS,
      data: { ...common, phase: "blank" } },
  ];
  if (t.ask) {
    const probe = t.ask === "a" ? t.a : t.b;
    const correct_side = t.ask === "a" ? t.a_side : (t.a_side === "left" ? "right" : "left");
    tl.push({
      type: jsPsychHtmlButtonResponse,
      stimulus: `<div class="question"><p>この画像は、直前の画面の <b>左右どちら</b> にありましたか？</p>
                 <img class="probe" src="${img(probe)}" draggable="false"></div>`,
      choices: ["左", "右"],
      button_html: (choice) => `<button class="jspsych-btn side-btn">${choice}</button>`,
      data: { ...common, phase: "question", asked: t.ask, probe_img: probe, correct_side },
      on_finish: (d) => {
        d.response_side = d.response === 0 ? "left" : "right"; // ボタンの番号（0 = 左、1 = 右）を左右に直す
        d.correct = d.response_side === d.correct_side;
      },
    });
    if (practice) {
      tl.push({
        type: jsPsychHtmlButtonResponse,
        stimulus: () => {
          const last = jsPsych.data.get().last(1).values()[0];
          const ans = last.correct_side === "left" ? "左" : "右";
          return last.correct
            ? `<div class="question"><p class="ok">正解です。</p></div>`
            : `<div class="question"><p class="ng">正しくは「${ans}」でした。</p>
               <p>マウスを動かして、両方の画像をよく見てください。</p></div>`;
        },
        choices: ["次へ"],
        data: { ...common, phase: "feedback" },
      });
    }
  }
  return tl;
}

// ---------- 画面の文言 ----------
// 画面送りもすべてマウスのボタンで行う（キーボードは年齢の入力だけ）
const page = (html) => ({
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="inst">${html}</div>`,
  choices: ["次へ"],
  data: { phase: "instruction" },
});

const welcome = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="inst"><h2>画像を見る課題</h2>
    <p>この課題は、パソコン（マウスまたはトラックパッド）で行ってください。スマートフォンやタブレットでは行えません。</p>
    <p>所要時間は15〜20分です。途中で画面を閉じないでください。</p></div>`,
  choices: ["次へ"],
  data: { phase: "welcome" },
};

const browserCheck = {
  type: jsPsychBrowserCheck,
  minimum_width: CONFIG.MIN_W,
  minimum_height: CONFIG.MIN_H,
  inclusion_function: (d) => !d.mobile,
  exclusion_message: (d) => d.mobile
    ? "<p>この課題はパソコンでのみ実施できます。パソコンからもう一度アクセスしてください。</p>"
    : "<p>画面（ウィンドウ）が小さすぎるため実施できません。ブラウザのウィンドウを大きくしてからもう一度アクセスしてください。</p>",
  window_resize_message: `<p>ブラウザのウィンドウが小さすぎます。</p>
    <p>ウィンドウを最大化するなどして、少なくとも横 <span id="browser-check-min-width"></span> ×
    縦 <span id="browser-check-min-height"></span> ピクセルにしてください。</p>
    <p>現在の大きさ：横 <span id="browser-check-actual-width"></span> × 縦 <span id="browser-check-actual-height"></span></p>`,
  resize_fail_button_text: "大きくできない",
  data: { phase: "browser_check" },
};

const mouseviewCheck = {
  type: jsPsychCallFunction,
  func: () => {
    let s = null;
    try { s = window.mouseview && window.mouseview.checkSupport ? window.mouseview.checkSupport() : null; } catch (e) { s = null; }
    if (!s || s.renderer === null) {
      jsPsych.abortExperiment("<p>お使いのブラウザではこの課題を表示できません。最新の Chrome、Edge、Firefox のいずれかでもう一度お試しください。</p>");
    }
    return s ? s.renderer : null;
  },
  data: { phase: "mouseview_check" },
};

const preload = {
  type: jsPsychPreload,
  images: ["low", "high", "neutral", "practice"].flatMap((cat) =>
    PAIRS[cat].flatMap((n) => [img(`${PREFIX[cat]}${n}`), img(`${PREFIX[cat]}${n}_1`)])),
  message: "<p>画像を読み込んでいます…</p>",
  error_message: "<p>画像を読み込めませんでした。ページを再読み込みしてください。</p>",
  data: { phase: "preload" },
};

const fullscreenOn = {
  type: jsPsychFullscreen,
  fullscreen_mode: true,
  message: "<div class='inst'><p>課題は全画面で行います。下のボタンを押すと全画面になります。</p></div>",
  button_label: "全画面にして始める",
  data: { phase: "fullscreen_on" },
};
const fullscreenOff = { type: jsPsychFullscreen, fullscreen_mode: false, data: { phase: "fullscreen_off" } };

const instructions = [
  page(`<h2>課題の説明（1/3）</h2>
    <p>画面に <b>2枚の画像</b> が左右に表示されます。</p>
    <p>画面は白くぼやけていて、<b>マウスの周りの丸い部分だけ</b> がはっきり見えます。</p>
    <p>マウスを動かして、画像を <b>自由に</b> 見てください。見方に正解はありません。</p>`),
  page(`<h2>課題の説明（2/3）</h2>
    <p>各画面は <b>10秒間</b> 表示され、自動で次に進みます。</p>
    <p>各画面の前に、画面中央に ＋ が出ます。<b>＋ にマウスを合わせると</b> 画像が表示されます。</p>`),
  page(`<h2>課題の説明（3/3）</h2>
    <p>ときどき、直前の画面について <b>簡単な質問</b> が出ます（画像が左右どちらにあったか）。</p>
    <p>画面の「左」「右」のボタンを <b>マウスでクリック</b> して答えてください。</p>
    <p>まず練習を3回行います。</p>`),
];

const practiceEnd = page(`<p>練習は終わりです。</p>
  <p>ここから本番です（全${SHORT ? 6 : 60}画面、途中に1回休憩があります）。</p>
  <p>引き続き、マウスを動かして画像を自由に見てください。</p>`);

const breakPage = page(`<p>半分が終わりました。少し休憩してください。</p><p>準備ができたら次へ進んでください。</p>`);

// ---------- 質問紙（課題の後。Study 1・2 と同じ項目・順序） ----------
const demographics = {
  type: jsPsychSurveyHtmlForm,
  preamble: "<p>あなた自身について教えてください。</p>",
  html: `
    <div class="form">
      <p>あなたの性別を教えてください</p>
      <label><input type="radio" name="sex" value="1" required> 男性</label>
      <label><input type="radio" name="sex" value="2"> 女性</label>
      <label><input type="radio" name="sex" value="3"> その他</label>
      <p>あなたの年齢を教えてください</p>
      <input type="number" name="age" min="0" max="120" required> 歳
      <p>あなたの居住形態を教えてください</p>
      <label><input type="radio" name="livingstyle" value="1" required> 単身</label>
      <label><input type="radio" name="livingstyle" value="2"> 家族や友人等と同居</label>
      <p>今あなたは空腹ですか</p>
      <label><input type="radio" name="hungry1" value="1" required> まったく空腹ではない</label>
      <label><input type="radio" name="hungry1" value="2"> あまり空腹ではない</label>
      <label><input type="radio" name="hungry1" value="3"> どちらでもない</label>
      <label><input type="radio" name="hungry1" value="4"> やや空腹である</label>
      <label><input type="radio" name="hungry1" value="5"> とても空腹である</label>
    </div>`,
  button_label: "次へ",
  data: { phase: "demographics" },
};

const TOES_ITEMS = [
  "栄養素を摂取するために食べる", "食べることは作業である", "空腹を満たすために食べる",
  "リラックスするために食べる", "気持ちを満たすために食べる", "食べることは苦痛である",
  "家族や友人との団らんのために食べる", "より健康になるために食べる", "生きるために食べる",
  "義務だから食べる", "食べることは命をいただくことである", "他人と話題を共有するために食べる",
  "美容のために食べる", "食べることは面倒である", "食べものに感謝している",
  "習慣だから食べる", "ストレスを解消するために食べる", "他人と親しくなるために食べる",
  "食べることは楽しみである", "体型を維持するために食べる",
];
const AGREE = ["まったく<br>あてはまらない", "あてはまらない", "あまり<br>あてはまらない", "どちらでもない",
               "ややあてはまる", "あてはまる", "非常に<br>あてはまる"];
const toes = {
  type: jsPsychSurveyLikert,
  preamble: `<p>以下は食事に関するあなた自身の考えにどの程度あてはまりますか？<br>
             世間一般の考えではなく自分自身が考えている程度を選んでください。</p>`,
  questions: TOES_ITEMS.map((q, i) => ({ prompt: q, labels: AGREE, required: true, name: `toes${i + 1}` })),
  scale_width: 760,
  button_label: "次へ",
  data: { phase: "toes" },
  // 回答は 0〜6 で保存される（1〜7 に直すには +1）
};

// ---------- 全体の流れ ----------
const timeline = [];
if (SURVEY_ONLY) {
  timeline.push(demographics, toes);
} else {
timeline.push(welcome, browserCheck, mouseviewCheck, preload, fullscreenOn);
timeline.push(...instructions);
for (const t of buildPracticeTrials()) timeline.push(...trialTimeline(t, true));
timeline.push(practiceEnd);
const MAIN = buildMainTrials();
MAIN.forEach((t, i) => {
  if (i > 0 && t.block === 2 && MAIN[i - 1].block === 1) timeline.push(breakPage);
  timeline.push(...trialTimeline(t, false));
});
timeline.push(page("<p>画像の課題は終わりです。続いて、いくつかの質問にお答えください。</p>"));
timeline.push(demographics, toes, fullscreenOff);
}

jsPsych.run(timeline);
