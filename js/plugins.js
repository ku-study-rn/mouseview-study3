// =====================================================================
// この実験のために作った jsPsych プラグイン（2つ）
//   jsPsychMouseFix  … 中央の＋にマウスを合わせると次へ進む（毎試行、マウスの位置を中央にそろえる）
//   jsPsychImagePair … 2枚の画像を左右に決まった時間だけ表示し、画像の位置（画面上の座標）を記録する
// =====================================================================

var jsPsychMouseFix = (function (jspsych) {
  "use strict";
  const info = {
    name: "mouse-fix",
    version: "1.0.0",
    parameters: {
      radius: { type: jspsych.ParameterType.INT, default: 40 },
      hold_ms: { type: jspsych.ParameterType.INT, default: 300 },
      message: { type: jspsych.ParameterType.HTML_STRING, default: "" },
    },
    data: {
      fix_ms: { type: jspsych.ParameterType.INT },
    },
  };

  class MouseFixPlugin {
    constructor(jsPsych) {
      this.jsPsych = jsPsych;
    }
    trial(display_element, trial) {
      display_element.innerHTML =
        '<div class="fix-wrap"><div id="fix" class="fix">+</div></div>' +
        '<div class="fix-msg">' + trial.message + "</div>";
      const t0 = performance.now();
      let pos = null;
      let since = null;
      const onMove = (e) => { pos = { x: e.clientX, y: e.clientY }; };
      document.addEventListener("mousemove", onMove);
      const timer = setInterval(() => {
        const el = document.getElementById("fix");
        if (!el || !pos) return;
        const r = el.getBoundingClientRect();
        const d = Math.hypot(pos.x - (r.left + r.width / 2), pos.y - (r.top + r.height / 2));
        if (d <= trial.radius) {
          el.classList.add("on");
          if (since === null) since = performance.now();
          if (performance.now() - since >= trial.hold_ms) {
            clearInterval(timer);
            document.removeEventListener("mousemove", onMove);
            display_element.innerHTML = "";
            this.jsPsych.finishTrial({ fix_ms: Math.round(performance.now() - t0) });
          }
        } else {
          el.classList.remove("on");
          since = null;
        }
      }, 30);
    }
  }
  MouseFixPlugin.info = info;
  return MouseFixPlugin;
})(jsPsychModule);


var jsPsychImagePair = (function (jspsych) {
  "use strict";
  const info = {
    name: "image-pair",
    version: "1.0.0",
    parameters: {
      left: { type: jspsych.ParameterType.IMAGE, default: undefined },
      right: { type: jspsych.ParameterType.IMAGE, default: undefined },
      duration: { type: jspsych.ParameterType.INT, default: 10000 },
    },
    data: {
      left_rect: { type: jspsych.ParameterType.OBJECT },
      right_rect: { type: jspsych.ParameterType.OBJECT },
      win_w: { type: jspsych.ParameterType.INT },
      win_h: { type: jspsych.ParameterType.INT },
      shown_ms: { type: jspsych.ParameterType.INT },
    },
  };

  const rectOf = (el) => {
    const r = el.getBoundingClientRect();
    // MouseView.js の座標（ページ上のピクセル）に合わせて、スクロール量を足しておく
    return { x: Math.round(r.left + window.scrollX), y: Math.round(r.top + window.scrollY),
             w: Math.round(r.width), h: Math.round(r.height) };
  };
  const logMV = (label) => {
    if (window.mouseview && typeof window.mouseview.logEvent === "function") window.mouseview.logEvent(label);
  };

  class ImagePairPlugin {
    constructor(jsPsych) {
      this.jsPsych = jsPsych;
    }
    trial(display_element, trial) {
      display_element.innerHTML =
        '<div class="pair"><img id="img-left" src="' + trial.left + '" draggable="false">' +
        '<img id="img-right" src="' + trial.right + '" draggable="false"></div>';
      // 画像が描画されてから位置を測り、表示開始の印を MouseView.js のデータに入れる
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const L = rectOf(document.getElementById("img-left"));
          const R = rectOf(document.getElementById("img-right"));
          const onset = performance.now();
          logMV("stim_on");
          this.jsPsych.pluginAPI.setTimeout(() => {
            logMV("stim_off");
            display_element.innerHTML = "";
            this.jsPsych.finishTrial({
              left_rect: L, right_rect: R,
              win_w: window.innerWidth, win_h: window.innerHeight,
              shown_ms: Math.round(performance.now() - onset),
            });
          }, trial.duration);
        });
      });
    }
  }
  ImagePairPlugin.info = info;
  return ImagePairPlugin;
})(jsPsychModule);
