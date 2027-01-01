/* ==========================================================================
   BUMPY VERTEBRA — 动态海报 / Dynamic Poster
   瑞士国际主义版式 · 380 × 570 · 8 秒无缝循环 · p5.js 2.3.4
   母题：脊椎节段即网格单元；每一节的棘突长短错落，构成「凹凸」轮廓，
   也让版面的右边缘成为一条会呼吸的骨线。
   SPACE 暂停 · R 重播 · 移动鼠标产生印刷套准视差
   ========================================================================== */

/* ---------- 画布与时间 ---------- */
const PW = 380;            // 逻辑宽 = 20 个模数
const PH = 570;            // 逻辑高 = 30 个模数
const CYCLE = 8000;        // 一次完整循环（毫秒）
const M = 19;              // 细网格模数
const XL = 19;             // 左页边
const XR = 361;            // 右页边

/* ---------- 色板：纸、墨、正红、灰 ---------- */
const PAPER = '#F4F1E9';
const INK   = '#131211';
const RED   = '#C7221A';
const RED_D = '#A6140D';
const GREY  = '#8D887B';
const WHITE = '#FFFFFF';

/* ---------- 版式坐标 ---------- */
const HEAD_Y   = 19;       // 页眉基线
const RULE_Y   = 46;       // 页眉细线
const BLOCK    = { x: 19, y: 76, w: 209, h: 228 };      // 红色椎体 11M × 12M
const DISC     = { x: 260, y: 181, r: 44 };              // 灰色椎间盘，咬进椎体 26px
const SPIKE    = { x1: 178, y1: 304, x2: 206, y2: 304, tipY: 344 };  // 棘突，自椎体底缘下伸
const TITLE_BASE = 424;
const SUB_BASE   = 472;
const TITLE_SIZE = 62;
const SUB_SIZE   = 58;
const SEG_BASE = 86;       // 第一节椎体的顶边
const SEG_STEP = 25.5;     // 节距（含 4.5 的椎间隙）
const SEG_H    = 21;
const SEG_X    = 38;
const SEG_W0   = 100;      // 第一节椎体宽
const SEG_W1   = 126;      // 末节椎体宽（椎体渐粗）
const BUMPS    = [12, 6, 14, 7, 11, 5, 13, 8];   // 八根棘突的长短起伏
const SLOPES   = [0.16, 0.32, 0.22, 0.38, 0.18, 0.34, 0.24, 0.30];  // 八根棘突的下倾角
const FOOT_RULE = 542;

const FONT = 'Arial, "Helvetica Neue", Helvetica, sans-serif';

/* ---------- 时间轴（相位 0–1） ---------- */
const P = {
  wipeIn:   [0.858, 0.962],   // 红版自下而上盖满
  wipeOut:  [0.030, 0.116],   // 红版继续上移离场
  tick: 0.100, tickGap: 0.0034, tickDur: 0.080,
  head: [0.104, 0.164],
  block:[0.132, 0.210],
  seg: 0.166,  segGap: 0.0115, segDur: 0.112,
  disc: [0.252, 0.334],
  spike:[0.330, 0.406],
  rule: [0.318, 0.402],
  title: 0.332, titleGap: 0.0125, titleDur: 0.112,
  sub:   0.384, subGap: 0.0095,  subDur: 0.104,
  meta: [0.442, 0.500],
  foot: [0.462, 0.524],
  act:  [0.498, 0.614],        // 进入「活海报」状态
};

/* ---------- 状态 ---------- */
let clock = CYCLE * 0.62;    // 打开即见成品海报，8 秒后自然进入换版
let T = 0;
let paused = false;
let grain = null;
let mx = 0, my = 0;

/* ==========================================================================
   缓动（手写采样，无线性糊弄）
   ========================================================================== */
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const range   = (p, a, b) => clamp01((p - a) / (b - a));
const eOutCubic   = x => 1 - Math.pow(1 - x, 3);
const eInOutCubic = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eOutExpo    = x => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const eOutQuint   = x => 1 - Math.pow(1 - x, 5);
const eInOutQuart = x => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);
const eOutBack    = (x, s = 1.45) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);

/* ==========================================================================
   setup / draw
   ========================================================================== */
function setup() {
  const c = createCanvas(PW, PH);
  c.parent('stage');
  pixelDensity(2);                 // 760 × 1140 物理像素
  frameRate(60);
  buildGrain();
}

function draw() {
  /* —— 时间 —— */
  if (window.__manual) {
    T = window.__manualT;
  } else {
    if (!paused) clock += deltaTime;
    T = (((clock % CYCLE) + CYCLE) % CYCLE) / CYCLE;
  }

  background(PAPER);
  grainLayer();

  /* —— 印刷套准视差 —— */
  const tmx = constrain((mouseX - PW / 2) / (PW / 2), -1, 1);
  const tmy = constrain((mouseY - PH / 2) / (PH / 2), -1, 1);
  mx += (tmx - mx) * 0.09;
  my += (tmy - my) * 0.09;

  const act = eInOutCubic(range(T, P.act[0], P.act[1]));
  const wave = T * Math.PI * 2 * 2;            // 8 秒两个波，沿脊椎下传
  const breathe = Math.sin(T * Math.PI * 2);

  push();
  translate(-mx * 5 * act, -my * 4 * act);

  header(eOutExpo(range(T, P.head[0], P.head[1])));
  ticks(wave, act);
  blockAndSegs(wave, act);
  discAt(wave, act);
  spikeAt(act);
  typography(act);
  footerAt(eInOutCubic(range(T, P.foot[0], P.foot[1])));

  pop();

  /* 覆盖层：印刷换版 */
  wipePlate();

  /* 逐帧导出用的同步计数（不影响交互） */
  if (window.__manual) window.__draws = (window.__draws || 0) + 1;
}

/* ==========================================================================
   纸与墨
   ========================================================================== */
function buildGrain() {
  grain = createGraphics(PW * 2, PH * 2);
  grain.pixelDensity(1);
  grain.loadPixels();
  const px = grain.pixels;
  for (let i = 0; i < px.length; i += 4) {
    const n = 118 + Math.floor(Math.random() * 137);
    px[i] = n; px[i + 1] = n; px[i + 2] = n; px[i + 3] = 255;
  }
  grain.updatePixels();
}

function grainLayer() {
  if (!grain) return;
  push();
  blendMode(MULTIPLY);
  tint(255, 9);
  image(grain, 0, 0, PW, PH);
  pop();
}

function withA(hex, a) {
  const c = color(hex);
  c.setAlpha(clamp01(a) * 255);
  return c;
}

/* ==========================================================================
   文字工具：逐字排版，靠字距与基线建立秩序
   ========================================================================== */
function small(str, x, y, size, track, hex, alpha) {
  if (alpha <= 0.003) return;
  push();
  textFont(FONT);
  textSize(size);
  textStyle(NORMAL);
  const ctx = drawingContext;
  if ('letterSpacing' in ctx) ctx.letterSpacing = track + 'px';
  fill(withA(hex, alpha));
  text(str, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  pop();
}

function spacedWidth(str, size, track) {
  push();
  textFont(FONT);
  textSize(size);
  textStyle(NORMAL);
  const w = textWidth(str) + track * (str.length - 1);
  pop();
  return w;
}

function typeLetters(str, x, baseY, size, track, colorFn, progFn, maxAlpha) {
  push();
  textFont(FONT);
  textSize(size);
  textStyle(BOLD);
  let cx = x;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charAt(i);
    const st = clamp01(progFn(i));
    const w = textWidth(ch);
    if (st > 0.004) {
      const c = color(colorFn(i));
      c.setAlpha(st * maxAlpha * 255);
      fill(c);
      text(ch, cx, baseY + (1 - eOutQuint(st)) * 26);   // 自下而上落位
    }
    cx += w + track;
  }
  pop();
}

/* ==========================================================================
   1. 页眉：细线、刊头、编号
   ========================================================================== */
function header(a) {
  if (a <= 0.003) return;
  stroke(withA(INK, 0.46 * a));
  strokeWeight(1);
  line(XL, RULE_Y, XL + (XR - XL) * a, RULE_Y);
  noStroke();

  small('BUMPY VERTEBRA', XL, HEAD_Y, 9.5, 3.4, INK, 0.95 * a);

  const right = 'N° 01 — 2026';
  const w = spacedWidth(right, 8.5, 2.0);
  small(right, XR - w, HEAD_Y, 8.5, 2.0, GREY, 0.92 * a);
}

/* ==========================================================================
   2. 刻度尺：18 格，波过时抬起并转红
   ========================================================================== */
function ticks(wave, act) {
  for (let i = 0; i <= 18; i++) {
    const ap = eOutQuint(range(T, P.tick + i * P.tickGap,
                                  P.tick + i * P.tickGap + P.tickDur));
    if (ap <= 0.003) continue;
    const x = XL + i * M;
    const hit = Math.max(0, Math.sin(wave - i * 0.42)) * act;
    const h = (4 + hit * 5.5) * ap;
    if (hit > 0.15) stroke(withA(RED, 0.26 + 0.5 * hit));
    else stroke(withA(INK, 0.32 * ap));
    strokeWeight(0.9);
    line(x, RULE_Y, x, RULE_Y + h);
  }
  noStroke();
}

/* ==========================================================================
   3. 红色椎体 + 八节白色脊椎（版式主体）
   ========================================================================== */
function blockAndSegs(wave, act) {
  const bp = eOutExpo(range(T, P.block[0], P.block[1]));
  if (bp <= 0.003) return;

  const mis = 0.34 * Math.sin(T * Math.PI * 2);      // 套印微错位
  const w = BLOCK.w * bp;

  noStroke();
  fill(RED);
  rect(BLOCK.x + mis, BLOCK.y, w, BLOCK.h);
  stroke(withA(RED_D, 0.5));
  strokeWeight(0.6);
  rect(BLOCK.x + mis, BLOCK.y, w, BLOCK.h);
  noStroke();

  /* 红块内裁切 */
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath();
  ctx.rect(BLOCK.x + mis, BLOCK.y, w, BLOCK.h);
  ctx.clip();

  /* 八节椎体：自 C1 到 C8 渐高渐宽，空心白框 + 向右下伸出的棘突 */
  let yCursor = 86;
  for (let i = 0; i < 8; i++) {
    const ap = eOutQuint(range(T, P.seg + i * P.segGap,
                                P.seg + i * P.segGap + P.segDur));
    const h = 17 + i * 1.3;             // 椎体自颈到腰渐高
    const yTop = yCursor;
    yCursor += h + 4.2;                 // 椎间隙
    if (ap <= 0.003) continue;

    const phase = wave - i * 0.62;
    const wob = 4.0 * Math.sin(phase) * act;
    const grow = eOutExpo(ap);
    const lit = Math.max(0, Math.sin(phase)) * act;

    const tw = (SEG_W0 + (SEG_W1 - SEG_W0) * (i / 7)) * grow;   // 椎体自 C1 到 C8 渐粗
    if (tw < 1.4) continue;

    /* 椎体：空心白框，红底留在框内 */
    noFill();
    stroke(withA(WHITE, 0.90 + 0.10 * lit));
    strokeWeight(1.35 + 0.7 * lit);
    rect(SEG_X + wob, yTop, tw, h);

    /* 棘突：自椎体右缘偏下处斜伸，长短与角度都错落 */
    if (tw > 12) {
      const len = (14 + BUMPS[i] * 1.9 + 2.5 * lit) * clamp01((tw - 12) / 30);
      const slope = SLOPES[i];
      const rootX = SEG_X + wob + tw;
      const rootY = yTop + h * 0.70;
      push();
      strokeCap(ROUND);
      strokeWeight(3.0);
      stroke(withA(WHITE, 0.90));
      line(rootX, rootY, rootX + len, rootY + len * slope);
      pop();
    }
  }

  ctx.restore();

  /* 红块右缘的注解，落在椎间盘上方 */
  const la = eInOutCubic(range(T, 0.330, 0.420));
  if (la > 0.01) {
    small('VERTEBRAL COLUMN', 244, 92, 6.4, 2.0, INK, 0.7 * la);
    small('C1 — C8 / 08 SEGMENTS', 244, 103, 6.4, 1.6, GREY, 0.8 * la);
  }
}

/* ==========================================================================
   4. 灰色椎间盘：与椎体相切；同心环与刻度自转，弧线扫描
   ========================================================================== */
function discAt(wave, act) {
  const dp = eOutBack(range(T, P.disc[0], P.disc[1]), 1.6);
  if (dp <= 0.003) return;
  const k = clamp01(dp);
  const cy = DISC.y + 3.0 * Math.sin(wave) * act;
  const r = DISC.r * k;

  /* 半透明灰叠加：压在红块上的部分自然变成暗红，像叠印 */
  noStroke();
  fill(withA(GREY, 0.32 + 0.38 * k));
  ellipse(DISC.x, cy, r * 2, r * 2);

  /* 外环 */
  noFill();
  stroke(withA(INK, 0.40 * k));
  strokeWeight(1.0);
  ellipse(DISC.x, cy, r * 1.96, r * 1.96);

  /* 内环偏心：椎间盘不是同心圆，髓核偏后 */
  strokeWeight(0.75);
  stroke(withA(INK, 0.28 * k));
  ellipse(DISC.x + 2.6, cy + 1.2, r * 1.06, r * 1.06);

  /* 外环内侧 24 根极短刻度：纤维环，随循环缓慢自转 */
  const rot = T * Math.PI * 2 * 0.5;
  for (let i = 0; i < 24; i++) {
    const a = rot + i * TWO_PI / 24;
    stroke(withA(INK, 0.16 * k));
    strokeWeight(0.7);
    line(DISC.x + Math.cos(a) * r * 0.80, cy + Math.sin(a) * r * 0.80,
         DISC.x + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94);
  }

  /* 髓核：偏右后，打破同心圆的“靶心”感 */
  noStroke();
  fill(withA(RED, 0.95));
  ellipse(DISC.x + 3.0, cy + 1.4, 10.5, 10.5);
  noStroke();
}

/* ==========================================================================
   5. 黑色棘突：自椎体底缘向下弹出，落位后极缓摆动
   ========================================================================== */
function spikeAt(act) {
  const sp = eOutBack(range(T, P.spike[0], P.spike[1]), 1.8);
  if (sp <= 0.003) return;
  const breathe = Math.sin(T * Math.PI * 2);
  const k = clamp01(sp);
  const rot = Math.sin(T * Math.PI * 2 * 1.5) * 0.012 * act;
  const cx = (SPIKE.x1 + SPIKE.x2) / 2;

  push();
  translate(cx, SPIKE.y1);
  rotate(rot);
  scale(k, k);
  noStroke();
  fill(withA(INK, 0.96));
  triangle(-(cx - SPIKE.x1), 0,
           (SPIKE.x2 - cx), 0,
           0, SPIKE.tipY - SPIKE.y1);
  pop();
}

/* ==========================================================================
   6. 主副标题 + 红色基准线
   ========================================================================== */
function typography(act) {
  const rp = eInOutCubic(range(T, P.rule[0], P.rule[1]));
  if (rp > 0.003) {
    stroke(withA(RED, 0.92));
    strokeWeight(1.2);
    line(XL, 372, XL + (XR - XL) * rp, 372);
    noStroke();
  }

  /* 主标题：M 用正红，断一次字 / 一次色 */
  const tProg = i => eOutQuint(range(T, P.title + i * P.titleGap,
                                      P.title + i * P.titleGap + P.titleDur));
  typeLetters('BUMPY', XL, TITLE_BASE, TITLE_SIZE, -1.2,
              i => (i === 2 ? RED : INK), tProg, 0.97);

  /* 副标题：字距拉开，形成层级 */
  const sProg = i => eOutQuint(range(T, P.sub + i * P.subGap,
                                      P.sub + i * P.subGap + P.subDur));
  typeLetters('VERTEBRA', XL, SUB_BASE, SUB_SIZE, 1.2,
              () => INK, sProg, 0.93);

  /* 右下注解，落在椎间盘下方 */
  const ma = eInOutCubic(range(T, P.meta[0], P.meta[1]));
  if (ma > 0.01) {
    small('SPINE / 08 SEGMENTS', 246, 268, 6.6, 1.6, INK, 0.86 * ma);
    small('OFFSET LITHOGRAPHY', 246, 280, 6.6, 1.6, GREY, 0.6 * ma);
  }
}

/* ==========================================================================
   7. 页脚：两条细线 + 三组信息
   ========================================================================== */
function footerAt(a) {
  if (a <= 0.003) return;

  stroke(withA(INK, 0.2 * a));
  strokeWeight(0.8);
  line(XL, 502, XL + (XR - XL) * a, 502);
  noStroke();

  small('SWISS INTERNATIONAL STYLE · GRID 19', XL, 520, 6.6, 1.5, INK, 0.86 * a);

  const right = '380 × 570 · 8 s LOOP';
  const w = spacedWidth(right, 6.6, 1.5);
  small(right, XR - w, 520, 6.6, 1.5, GREY, 0.86 * a);

  stroke(withA(INK, 0.36 * a));
  strokeWeight(1);
  line(XL, FOOT_RULE, XL + (XR - XL) * a, FOOT_RULE);
  noStroke();

  small('01 / 08', XL, 558, 6.2, 1.4, GREY, 0.8 * a);
  const r2 = 'P5.JS · 2026';
  const w2 = spacedWidth(r2, 6.2, 1.4);
  small(r2, XR - w2, 558, 6.2, 1.4, GREY, 0.68 * a);
}

/* ==========================================================================
   8. 右侧竖排标签
   ========================================================================== */
function spineLabel(a) {
  if (a <= 0.003) return;
  push();
  translate(352, 300);
  rotate(-HALF_PI);
  small('VERTEBRAL COLUMN / C1–C8', 0, 0, 7.2, 1.8, GREY, 0.78 * a);
  pop();
}

/* ==========================================================================
   9. 换版：满版红 + 反白标题，循环接缝藏在这里
   ========================================================================== */
function wipePlate() {
  let y = null;
  if (T >= P.wipeIn[0]) {
    y = PH - eInOutCubic(range(T, P.wipeIn[0], P.wipeIn[1])) * PH;
  } else if (T <= P.wipeOut[1]) {
    y = -eInOutCubic(range(T, P.wipeOut[0], P.wipeOut[1])) * PH;
  } else {
    return;
  }

  const vis = clamp01(1 - Math.abs(y) / 55);

  noStroke();
  fill(RED);
  rect(0, y, PW, PH + 4);

  if (vis <= 0.01) return;

  small('N° 01 — SERIES / 2026', XL, y + 19, 8.5, 2.2, WHITE, 0.82 * vis);

  push();
  textFont(FONT);
  textStyle(BOLD);
  textSize(54);
  fill(withA(WHITE, 0.96 * vis));
  text('BUMPY', XL, y + 300);
  text('VERTEBRA', XL, y + 356);
  pop();

  small('SWISS INTERNATIONAL STYLE', XL, y + 46, 7.2, 2.0, WHITE, 0.62 * vis);

  /* 红版上的八节骨节：同一母题的反白简写 */
  noStroke();
  fill(withA(WHITE, 0.92 * vis));
  for (let i = 0; i < 8; i++) {
    rect(300, y + 120 + i * 21, 19, 15);
  }
  stroke(withA(WHITE, 0.55 * vis));
  strokeWeight(0.8);
  for (let i = 0; i < 8; i++) {
    line(300 + 19, y + 127.5 + i * 21, 300 + 19 + 12, y + 127.5 + i * 21);
  }
  noStroke();

  stroke(withA(WHITE, 0.32 * vis));
  strokeWeight(1);
  line(XL, y + PH - 48, XR, y + PH - 48);
  noStroke();
}

/* ==========================================================================
   交互
   ========================================================================== */
function keyPressed() {
  if (key === ' ') { paused = !paused; return false; }
  if (key === 'r' || key === 'R') { clock = 0; paused = false; }
}

/* ==========================================================================
   离线渲染入口：导出视频时逐帧驱动
   ========================================================================== */
window.__manual = false;
window.__manualT = 0.62;
window.__seek = function (p) {
  window.__manual = true;
  window.__manualT = p;
};
