// =====================================================================
// 設定ファイル（ふだん書き換えるのはこのファイルだけです）
// =====================================================================
const CONFIG = {
  // DataPipe のダッシュボードに表示される 12文字の Experiment ID を貼り付ける
  DATAPIPE_ID: "PASTE_YOUR_ID",

  // 試行の時間（ミリ秒）。MouseView.js の検証研究（Anwyl-Irvine et al., 2022）と同じ 10秒・1秒
  STIM_MS: 10000,
  BLANK_MS: 1000,

  // 開始の注視点：マウスがこの半径（px）の中に この時間（ms）とどまったら試行開始
  FIX_RADIUS: 40,
  FIX_HOLD_MS: 300,

  // MouseView.js の見え方（検証研究の既定値）
  // 円の中の見え方。"clear" = 完全に透明（検証研究の既定値 "classic" は、円の中にも覆いの色が薄く残る）
  APERTURE_MODE: "clear",
  // 円の大きさの設定値（既定値は classic の 5%）。clear では、円の直径 = 画面の「高さ」× この値（例：高さ 900px なら約 180px）
  APERTURE: "20%",
  OVERLAY_COLOUR: "White", // 周辺を覆う色（検証研究の既定値は "Black"）
  OVERLAY_ALPHA: 0.7,    // 周辺の覆いの濃さ（0〜1）。検証研究の既定値は 0.8
  OVERLAY_BLUR: 20,      // 周辺のぼかし（px）

  // 背景色。画像の背景は透明なので、白い背景だと白い物体（お皿など）が見えにくい。薄い灰色にしておく
  BG_COLOR: "#a8a8a8",

  // 画像の表示サイズ（画面幅に対する割合と上限 px）。元画像の解像度が上がっても同じ大きさで表示される
  IMG_VW: 30,
  IMG_MAX_PX: 480,
  // 2枚の画像の間隔（画面幅に対する割合）。円（直径は画面の高さの約 20%）より広くして、円が2枚に同時にかからないようにする
  GAP_VW: 14,

  // 関与の確認：本試行のうち何試行で「左右どちらにあったか」を聞くか（低カロリー・高カロリー・中性の内訳）
  CATCH: { low: 4, high: 4, neutral: 4 },

  // Yahoo!クラウドソーシングのチェック設問の答え（全員同じ4桁。Study 1・2 と同じ 1201）
  CHECK_NUMBER: "1201",

  // 画面サイズの下限（これより小さいと開始できない）
  MIN_W: 1000,
  MIN_H: 600,

  // DataPipe に試行ごとに送るか（false = 最後にまとめて1回送る。途中離脱者のデータは残らない）
  STREAM: false,
};

// URL の末尾に付けて動作を切り替える（例：…/index.html?test=1&short=1）
//   test=1  … DataPipe に送らず、最後にデータ（JSON）をダウンロードする（動作確認用）
//   short=1 … 本試行を 6試行だけにする（動作確認用）
//   pilot=1 … DataPipe に送るファイル名の先頭に PILOT_ を付ける（本番前のテスト送信用）
const URLP = new URLSearchParams(window.location.search);
// 「確認用_質問紙.html」から開いたとき（質問紙だけを表示し、データは送らない）
const SURVEY_ONLY = window.SURVEY_ONLY_PAGE === true;
const TEST = URLP.has("test") || SURVEY_ONLY;
const SHORT = URLP.has("short");
const PILOT = URLP.has("pilot");
