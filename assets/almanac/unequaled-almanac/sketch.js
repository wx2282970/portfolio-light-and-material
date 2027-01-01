// ============================================================
// Unequaled Almanac — Form Study 01
// 抽象几何构成海报 / 760 × 1140 设计坐标（2:3 竖版）
//
// 图形语言：圆 · 方 · 三角（三种基本形的比例、断裂、套色叠印）
// 印刷语言：纸纹颗粒、套色错位（multiply）、模数网格、裁切与定位标记
// 交互：鼠标 X 控制切割强度，鼠标 Y 控制图形密度
// 快捷键：SPACE 保存 / R 重新生成 / G 切换网格
//
// 说明：画布与像素密度由 p5 的 createCanvas / pixelDensity 负责，
//       需要精确控制的排版字距、套印混色、纸纹图案走 drawingContext。
// ============================================================

const DW = 760;              // 设计宽度
const DH = 1140;             // 设计高度
const SANS  = '"Archivo","Helvetica Neue",Arial,sans-serif';
const SERIF = '"Noto Serif SC","Songti SC",SimSun,serif';

// 四套印刷配色：纸色 / 墨色 / 三色油墨
const PALETTES = [
  { name: '朱拓', paper: '#F2EDE1', ink: '#1A1512', a: '#D83C22', b: '#1B4A86', c: '#DCA22F', dark: false },
  { name: '靛夜', paper: '#101418', ink: '#EDE6D8', a: '#F0603C', b: '#4C74C4', c: '#E0A94A', dark: true  },
  { name: '灰阶', paper: '#E9E7E2', ink: '#141618', a: '#7C8186', b: '#2B2F33', c: '#B4B8BB', dark: false },
  { name: '宣纸', paper: '#F8F4EA', ink: '#2B2620', a: '#B4452C', b: '#3E4A3A', c: '#C9B89A', dark: false }
];

const state = {
  seed: 20261126,
  cut: 0.50,
  den: 0.55,
  pal: 0,
  grid: true,
  grain: true,
  anim: true,
  t: 0
};

/* ---------------- 基础工具 ---------------- */

// 可复现的伪随机（同一 seed 得到同一张海报）
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp  = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Canvas 没有 letter-spacing，逐字排以控制字距
function spaced(ctx, str, x, y, o) {
  o = Object.assign({
    size: 10, track: 0.12, weight: 400, family: SANS,
    color: '#1A1512', align: 'left', outline: false, lw: 1, alpha: 1
  }, o || {});
  ctx.save();
  ctx.globalAlpha = o.alpha;
  ctx.font = `${o.weight} ${o.size}px ${o.family}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const chars = Array.from(str);
  const track = o.track * o.size;
  const ws = chars.map(ch => ctx.measureText(ch).width);
  const total = ws.reduce((s, w) => s + w, 0) + track * (chars.length - 1);
  let cx = x;
  if (o.align === 'right')  cx = x - total;
  if (o.align === 'center') cx = x - total / 2;
  chars.forEach((ch, i) => {
    if (o.outline) {
      ctx.strokeStyle = o.color;
      ctx.lineWidth = o.lw;
      ctx.strokeText(ch, cx, y);
    } else {
      ctx.fillStyle = o.color;
      ctx.fillText(ch, cx, y);
    }
    cx += ws[i] + track;
  });
  ctx.restore();
}

// 纸纹颗粒：生成一次噪声贴图，作为可重复图案铺满整版
const grainCache = new WeakMap();
function grainPattern(ctx) {
  if (grainCache.has(ctx)) return grainCache.get(ctx);
  const S = 220;
  const tile = document.createElement('canvas');
  tile.width = tile.height = S;
  const g = tile.getContext('2d');
  const img = g.createImageData(S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 120 + (Math.random() * 2 - 1) * 58;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const pat = ctx.createPattern(tile, 'repeat');
  grainCache.set(ctx, pat);
  return pat;
}

/* ============================================================
   主绘制：ctx 为 2D 上下文，W / H 为其像素尺寸
   ============================================================ */
function render(ctx, W, H, p) {

  const s = W / DW;
  const pal = PALETTES[p.pal];
  const t = p.anim ? p.t : 0;

  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.clearRect(0, 0, DW, DH);

  /* ---------- 1. 纸张底色 ---------- */
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, 0, DW, DH);

  const paperGrad = ctx.createLinearGradient(0, 0, DW * 0.6, DH);
  paperGrad.addColorStop(0, 'rgba(255,255,255,.05)');
  paperGrad.addColorStop(0.55, 'rgba(0,0,0,0)');
  paperGrad.addColorStop(1, 'rgba(0,0,0,.05)');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, DW, DH);

  /* ---------- 2. 模数网格 ---------- */
  if (p.grid) {
    ctx.strokeStyle = pal.ink;
    ctx.globalAlpha = pal.dark ? 0.13 : 0.075;
    ctx.lineWidth = 0.5;
    const x0 = 52, x1 = 708, y0 = 92, y1 = 1088;
    for (let i = 0; i <= 5; i++) {
      const x = lerp(x0, x1, i / 5);
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
    }
    for (let j = 0; j <= 9; j++) {
      const y = lerp(y0, y1, j / 9);
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    }
    ctx.globalAlpha = pal.dark ? 0.3 : 0.2;
    ctx.lineWidth = 1.2;
    [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 10); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  const r = rng(p.seed);
  const cut = clamp(p.cut, 0, 1);
  const den = clamp(p.den, 0, 1);
  const blend = pal.dark ? 'screen' : 'multiply';

  /* ---------- 3. 圆形系统 ---------- */
  const cx = 290, cy = 490, R = 158;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.07 + t * 0.012);
  ctx.globalCompositeOperation = blend;

  // 主环（开口大小随切割参数变化）
  ctx.strokeStyle = pal.a;
  ctx.globalAlpha = 0.92;
  ctx.lineWidth = lerp(18, 34, den);
  const sweep = lerp(0.55, 1.02, cut);
  ctx.beginPath();
  ctx.arc(0, 0, R, -Math.PI * 0.65, -Math.PI * 0.65 + Math.PI * 2 * sweep);
  ctx.stroke();

  // 套色错位：同形偏移重印
  ctx.globalAlpha = 0.34;
  ctx.strokeStyle = pal.b;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(3.2, -2.8, R * 0.992, Math.PI * 0.2, Math.PI * 1.16);
  ctx.stroke();

  // 内环（左侧偏置的局部弧，避免沦为「笑脸」读法）
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = pal.c;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, R * lerp(0.48, 0.64, den), Math.PI * 0.3 + t * 0.03, Math.PI * 1.35 + t * 0.03);
  ctx.stroke();

  // 实心小圆
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = pal.b;
  ctx.beginPath();
  ctx.arc(R * 0.52, R * 0.46, R * lerp(0.09, 0.16, den), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  /* ---------- 4. 正方形系统 ---------- */
  const sx = 548, sy = 528, S = 212;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(0.12 + t * 0.006);
  ctx.globalCompositeOperation = blend;

  // 套色错位底影（同尺寸，仅偏移）
  ctx.globalAlpha = 0.2;
  ctx.strokeStyle = pal.b;
  ctx.lineWidth = 7;
  ctx.strokeRect(-S / 2 + 3.6, -S / 2 - 4.2, S, S);

  // 外框发丝线
  ctx.globalAlpha = 0.86;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-S / 2, -S / 2, S, S);

  // 内框：错位量由切割参数驱动
  const off = lerp(4, 30, cut);
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 0.9;
  ctx.strokeRect(-S / 2 + off, -S / 2 - off * 0.45, S * 0.62, S * 0.62);

  // 套色实心方块
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = pal.a;
  ctx.fillRect(S / 2 - S * 0.28, S / 2 - S * 0.28, S * 0.26, S * 0.26);

  // 延伸轴线（只超出一小段，作为对位线）
  ctx.globalAlpha = 0.34;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-S / 2 - 7, 0); ctx.lineTo(S / 2 + 7, 0);
  ctx.moveTo(0, -S / 2 - 7); ctx.lineTo(0, S / 2 + 7);
  ctx.stroke();
  ctx.restore();

  /* ---------- 5. 三角场 ---------- */
  const tx = 238, ty = 816, TS = lerp(238, 306, den);
  const n = Math.round(lerp(3.2, 4.8, den));
  const cell = TS / n;
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(t * 0.006);
  ctx.globalCompositeOperation = blend;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const px = -TS / 2 + i * cell;
      const py = -TS / 2 + j * cell;
      const filled = r() < lerp(0.34, 0.72, den);
      const flip = ((i + j) % 2 === 0);
      ctx.beginPath();
      if (flip) {
        ctx.moveTo(px, py); ctx.lineTo(px + cell, py); ctx.lineTo(px, py + cell);
      } else {
        ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); ctx.lineTo(px, py + cell);
      }
      ctx.closePath();
      if (filled) {
        const ci = Math.floor(r() * 3);
        ctx.fillStyle = [pal.a, pal.b, pal.c][ci];
        ctx.globalAlpha = lerp(0.45, 0.9, r());
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.42;
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  /* ---------- 6. 条带系统 ---------- */
  const bars = Math.round(lerp(4, 8, den));
  ctx.save();
  ctx.translate(652, 758);
  ctx.rotate(-0.02);
  ctx.globalCompositeOperation = blend;
  for (let i = 0; i < bars; i++) {
    const w = lerp(3, 13, r()) * (1 - i / (bars + 3));
    const h = lerp(58, 190, r());
    const x = -i * lerp(9, 15, r());
    ctx.globalAlpha = lerp(0.22, 0.82, r());
    ctx.fillStyle = i % 3 === 0 ? pal.a : (i % 3 === 1 ? pal.b : pal.ink);
    ctx.fillRect(x, -h / 2, w, h);
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  /* ---------- 7. 切割：纸色横带撕裂画面 ---------- */
  const cuts = 1 + Math.round(cut * 4);
  for (let i = 0; i < cuts; i++) {
    const y = lerp(150, 980, (i + 0.4) / (cuts + 0.5)) + (r() - 0.5) * 40;
    const h = lerp(3, 18, r()) * lerp(0.7, 1.3, cut);
    ctx.save();
    ctx.translate(DW / 2, y);
    ctx.rotate((r() - 0.5) * 0.05);
    ctx.fillStyle = pal.paper;
    ctx.fillRect(-DW, -h / 2, DW * 2, h);
    ctx.restore();
  }

  /* ---------- 8. 印刷定位标记 ---------- */
  ctx.save();
  ctx.strokeStyle = pal.ink;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 0.9;
  [[22, 22], [DW - 22, 22], [22, DH - 22], [DW - 22, DH - 22]].forEach(([x, y]) => {
    ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x, y + 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 4.6, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.moveTo(40, 0); ctx.lineTo(40, 13);
  ctx.moveTo(DW - 40, 0); ctx.lineTo(DW - 40, 13);
  ctx.moveTo(40, DH); ctx.lineTo(40, DH - 13);
  ctx.moveTo(DW - 40, DH); ctx.lineTo(DW - 40, DH - 13);
  ctx.stroke();
  ctx.restore();

  /* ---------- 9. 排版 ---------- */
  const ink = pal.ink;

  // 页眉
  spaced(ctx, 'UNEQUALED ALMANAC', 52, 66, { size: 10, track: 0.3, weight: 600, color: ink, alpha: 0.9 });
  spaced(ctx, 'N° 01 — MMXXVI', 708, 66, { size: 10, track: 0.24, weight: 400, color: ink, align: 'right', alpha: 0.62 });

  // 主标题
  spaced(ctx, 'FORM', 52, 176, { size: 100, track: 0.02, weight: 700, color: ink, alpha: 0.97 });

  // STUDY：蓝色错位 + 墨色描边
  spaced(ctx, 'STUDY', 55, 274, { size: 100, track: 0.02, weight: 700, color: pal.a, outline: true, lw: 1, alpha: 0.55 });
  spaced(ctx, 'STUDY', 52, 272, { size: 100, track: 0.02, weight: 700, color: ink, outline: true, lw: 1.6, alpha: 0.95 });

  // 装饰线 + 副标题
  ctx.save();
  ctx.strokeStyle = ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(52, 296); ctx.lineTo(236, 296); ctx.stroke();
  ctx.restore();
  spaced(ctx, 'A STUDY OF CIRCLE, SQUARE AND TRIANGLE', 52, 316, { size: 8.5, track: 0.22, weight: 400, color: ink, alpha: 0.72 });

  // 右侧竖排中文
  ['构', '成', '练', '习'].forEach((ch, i) => {
    spaced(ctx, ch, 706, 402 + i * 32, { size: 17, track: 0, weight: 600, family: SERIF, color: ink, align: 'right', alpha: 0.85 });
  });
  ctx.save();
  ctx.strokeStyle = ink; ctx.globalAlpha = 0.3; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(704, 514); ctx.lineTo(704, 574); ctx.stroke();
  ctx.restore();

  // 印章
  ctx.save();
  ctx.translate(452, 916);
  ctx.rotate(-0.06);
  ctx.globalAlpha = pal.dark ? 0.85 : 0.9;
  ctx.fillStyle = pal.a;
  ctx.fillRect(-23, -23, 46, 46);
  ctx.globalAlpha = 0.95;
  spaced(ctx, '歷', 0, 10, { size: 26, track: 0, family: SERIF, weight: 900, color: pal.paper, align: 'center' });
  ctx.restore();

  // 页脚
  ctx.save();
  ctx.strokeStyle = ink; ctx.globalAlpha = 0.42; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(52, 990); ctx.lineTo(708, 990); ctx.stroke();
  ctx.restore();

  spaced(ctx, '圆 · 方 · 三角 / THREE PRIMITIVES', 52, 1016, { size: 9.5, track: 0.16, weight: 500, color: ink, alpha: 0.8 });
  spaced(ctx, '26 NOV 2026 — 小雪', 708, 1016, { size: 8.5, track: 0.18, weight: 400, family: SANS, color: ink, align: 'right', alpha: 0.62 });

  spaced(ctx, 'MOUSE X — CUT · MOUSE Y — DENSITY · SPACE — SAVE', 52, 1042, { size: 7.5, track: 0.13, weight: 400, color: ink, alpha: 0.45 });
  spaced(ctx, 'SCALE 1:1', 708, 1042, { size: 7.5, track: 0.13, weight: 400, color: ink, align: 'right', alpha: 0.45 });

  spaced(ctx, 'UNEQUALED ALMANAC — FORM STUDIES', 52, 1070, { size: 7, track: 0.3, weight: 400, color: ink, alpha: 0.38 });
  spaced(ctx, 'S/N ' + String(p.seed).slice(-6), 708, 1070, { size: 7, track: 0.2, weight: 400, color: ink, align: 'right', alpha: 0.38 });

  /* ---------- 10. 纸纹颗粒 ---------- */
  if (p.grain) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = grainPattern(ctx);
    ctx.fillRect(0, 0, DW, DH);
    ctx.restore();
  }
}

/* ============================================================
   p5 生命周期
   ============================================================ */
let mainCtx = null;

function fitCanvas() {
  const stage = document.getElementById('stage');
  const availH = Math.max(240, stage.clientHeight);
  const availW = Math.max(240, stage.clientWidth);
  let w = Math.min(availW, availH * (DW / DH));
  let h = w * (DH / DW);
  if (h > availH) { h = availH; w = h * (DW / DH); }
  return { w: Math.round(w), h: Math.round(h) };
}

function setup() {
  const size = fitCanvas();
  pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
  const c = createCanvas(size.w, size.h);
  c.parent('stage');
  c.id('poster');
  mainCtx = drawingContext;
  bindUI();
  draw();
}

function draw() {
  if (!mainCtx) return;
  if (state.anim) state.t += 0.009;
  render(mainCtx, width * pixelDensity(), height * pixelDensity(), state);
}

function windowResized() {
  const size = fitCanvas();
  resizeCanvas(size.w, size.h);
  mainCtx = drawingContext;
  draw();
}

/* ============================================================
   导出（按设计比例重绘，不放大原画布，4K 不失真）
   ============================================================ */
function exportPNG(longSide, name) {
  const H = longSide;
  const W = Math.round(H * (DW / DH));
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const octx = off.getContext('2d');
  render(octx, W, H, state);
  off.toBlob(blob => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, 'image/png');
}

/* ============================================================
   控件绑定
   ============================================================ */
function bindUI() {
  const $ = id => document.getElementById(id);
  const canvasEl = document.getElementById('poster');
  const cutEl = $('cut'), denEl = $('den');
  const vCut = $('vCut'), vDen = $('vDen'), vPal = $('vPal');

  function syncUI() {
    cutEl.value = state.cut;
    denEl.value = state.den;
    vCut.textContent = state.cut.toFixed(2);
    vDen.textContent = state.den.toFixed(2);
    vPal.textContent = PALETTES[state.pal].name;
    document.querySelectorAll('.sw').forEach((el, i) =>
      el.setAttribute('aria-pressed', String(i === state.pal)));
  }

  cutEl.addEventListener('input', e => { state.cut = parseFloat(e.target.value); syncUI(); if (!state.anim) draw(); });
  denEl.addEventListener('input', e => { state.den = parseFloat(e.target.value); syncUI(); if (!state.anim) draw(); });

  const swWrap = $('swatches');
  PALETTES.forEach((p, i) => {
    const b = document.createElement('button');
    b.className = 'sw';
    b.type = 'button';
    b.style.background = p.paper;
    b.title = p.name;
    b.innerHTML = `<i style="background:${p.a}"></i>`;
    b.addEventListener('click', () => { state.pal = i; syncUI(); if (!state.anim) draw(); });
    swWrap.appendChild(b);
  });

  function toggle(id, key, after) {
    $(id).addEventListener('click', e => {
      state[key] = !state[key];
      e.currentTarget.setAttribute('aria-pressed', String(state[key]));
      if (after) after();
      if (!state.anim) draw();
    });
  }
  toggle('tgGrid', 'grid');
  toggle('tgGrain', 'grain');
  $( 'tgAnim').addEventListener('click', e => {
    state.anim = !state.anim;
    e.currentTarget.setAttribute('aria-pressed', String(state.anim));
    if (!state.anim) draw();
  });

  $('roll').addEventListener('click', () => {
    state.seed = Math.floor(Math.random() * 99999991) + 1;
    if (!state.anim) draw();
  });

  // 鼠标：X 切割 / Y 密度
  canvasEl.addEventListener('pointermove', e => {
    const rect = canvasEl.getBoundingClientRect();
    state.cut = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    state.den = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    syncUI();
    if (!state.anim) draw();
  });

  $('save4k').addEventListener('click', () => exportPNG(4560, 'unequaled-almanac-4k.png'));
  $('save2x').addEventListener('click', () => exportPNG(2280, 'unequaled-almanac-2x.png'));

  window.addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); exportPNG(2280, 'unequaled-almanac.png'); }
    if (e.key === 'r' || e.key === 'R') {
      state.seed = Math.floor(Math.random() * 99999991) + 1;
      if (!state.anim) draw();
    }
    if (e.key === 'g' || e.key === 'G') $('tgGrid').click();
  });

  syncUI();
}
