/* Vattenkannan — häll upp allt vatten så att båda glasen får lika mycket.
   Barnet trycker på ett glas och en klunk vatten rinner dit från den stora
   kannan. Kannan blir tomare för varje klunk, glaset fylls — inget vatten
   försvinner och inget trollas fram. När kannan är tom och glasen har lika
   många klunkar blir det stjärna. Är det olika mycket går det alltid att
   hälla tillbaka en klunk i kannan och prova igen.
   Sista rundorna har ett smalt högt glas och en vid låg skål: samma mängd
   vatten, helt olika nivå — volymbevarande, nästa steg efter Mät med Kotten.
   Tränar: mängdbegrepp, dela lika, volymbevarande, ett-till-ett-räkning.
   Lgr22: matematik (antal, mängd, jämförelse) och språk (fler, färre, lika).
   Ingen förlust, ingen tidspress, ingen text att läsa — bilden och rösten bär. */
'use strict';

/* Skolappar's snippet (kotten.js from skolappar.org): rounds for a teacher's class mode */
const report = (name, value) => window.skolappar?.event(name, value);

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3', paper: '#fffdf7',
  sky1: '#cfe9f2', sky2: '#eef7e6', grass: '#a8cf8e', grassD: '#8bbb74', moss: '#c8e2b0',
  trunk: '#9a7038', trunkD: '#75532a', wood: '#d8a866', woodD: '#a87b3f', woodL: '#f0d5aa',
  mint: '#7bcbb6', mintD: '#4fae94', coral: '#ef8064', coralD: '#c9553f',
  star: '#f7c948', starD: '#dfa616', sun: '#ffd75e',
  water: '#7cc0dd', waterD: '#4f97b6', waterL: '#bfe6f4',
  glass: 'rgba(214,238,246,.55)', glassEdge: '#9fc4cf',
  dark: '#3b2f2a'
};

/* ---------------- rundorna ---------------- */
const RUNDOR = [
  { kanna: 4, v: ['glas', 'glas'], tips: 'Häll upp allt vattnet — lika mycket i båda.' },
  { kanna: 6, v: ['glas', 'glas'], tips: 'Häll upp allt vattnet — lika mycket i båda.' },
  { kanna: 6, v: ['smal', 'vid'], tips: 'Samma mängd — olika glas!' },
  { kanna: 8, v: ['mugg', 'smal'], tips: 'Samma mängd — olika glas!' }
];

const TAL = ['noll', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta'];

const ROST = {
  intro: 'Vattenkannan!',
  hjalp: 'Tryck på ett glas så rinner vattnet dit.',
  mal: 'Häll upp allt vattnet. Lika mycket i båda glasen!',
  olika: 'Oj, olika mycket! Häll tillbaka lite, så blir det lika.',
  tillbaka: 'Tillbaka i kannan.',
  lika: 'Lika mycket! Bra jobbat!',
  olikaGlas: 'Samma mängd vatten — fast glasen ser olika ut!',
  fest: 'Fyra glas! Bra jobbat!',
  fri: 'Nu får du hälla hur mycket du vill!',
  tom: 'Nu är kannan tom.'
};

/* ---------------- tillstånd ---------------- */
let W = 0, H = 0, DPR = 1;
const L = {};
const G = {
  screen: 'intro', runda: 0, kanna: 4, kvar: 4, kvarShown: 4,
  glas: [], stars: 0, t: 0, hits: [], conf: [], pour: null, klar: null,
  fri: false, hintT: 0, hintV: -1, olikaSagd: false, wiggle: -9, wigIdx: -1,
  puls: 0
};
window.__errs = [];

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------------- canvas och layout ---------------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}

function layout() {
  L.portrait = H >= W;
  const S = Math.min(W, H);
  L.titleY = H * 0.052;
  L.titleFs = clamp(Math.min(W * 0.032, H * 0.030), 13, 22);

  // stjärnrad uppe till höger (aldrig i solen)
  L.starR = clamp(S * 0.019, 7, 13);
  L.starGap = L.starR * 2.6;
  L.starX0 = W - 12 - L.starR - 3 * L.starGap;

  // bordet
  L.tableTop = H * (L.portrait ? 0.665 : 0.695);
  L.tableX0 = W * (L.portrait ? 0.06 : 0.335);
  L.tableX1 = W * 0.955;

  // kärlens storlek
  L.vs = clamp(S * 0.215, 86, 205);

  // glasen står på bordet
  if (L.portrait) {
    L.vx = [W * 0.295, W * 0.705];
  } else {
    L.vx = [W * 0.565, W * 0.815];
  }
  L.vBase = L.tableTop + 2;

  // kannan står på en stubbe (under intro-panelen)
  L.js = clamp(S * 0.30, 110, 235);
  L.jx = L.portrait ? W * 0.50 : W * 0.23;
  L.jBase = L.portrait ? H * 0.60 : H * 0.78;
  L.stubW = L.js * 0.66;
  L.stubTop = L.jBase;

  // den runda vidare-knappen — framför bordets framsida, ur vägen för glas och ben
  L.btnX = W / 2;
  L.btnY = L.tableTop + (H - L.tableTop) * 0.42;

  // Kotten — står på gräset framme till vänster, helt innanför kanten
  L.kx = L.portrait ? W * 0.15 : W * 0.075;
  L.ky = L.portrait ? H * 0.975 : H * 0.945;
  L.ks = L.portrait ? clamp(S * 0.20, 62, 118) : clamp(S * 0.22, 64, 126);
  L.kBe = L.portrait ? H * 0.30 : H * 0.42;
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function rect(x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
function tri(a, b, c, fill) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function setFont(fs) { ctx.font = 'bold ' + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif'; }
function mw(str, fs) { setFont(fs); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align) {
  setFont(fs);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
function fitFont(str, fs, maxW, min) {
  let f = fs;
  while (mw(str, f) > maxW && f > min) f -= 0.5;
  return f;
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
function roundRectPath(x, y, w, h, r) { rr(x, y, w, h, r); }

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  tryck: () => tone(520, 0.06, 'sine', 0.026),
  hall: () => {
    for (let i = 0; i < 4; i++) tone(560 + i * 120, 0.10, 'sine', 0.016, i * 0.05, 380 + i * 80);
    tone(220, 0.16, 'sine', 0.03, 0.10, 300);
  },
  gluck: () => { tone(300, 0.09, 'sine', 0.035, 0, 180); tone(420, 0.07, 'triangle', 0.02, 0.07); },
  tillbaka: () => { tone(240, 0.12, 'sine', 0.022, 0, 460); },
  fel: () => { tone(400, 0.12, 'sine', 0.028, 0, 300); tone(300, 0.13, 'sine', 0.02, 0.11, 230); },
  blom: () => { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.24, 'triangle', 0.042, i * 0.09)); },
  win: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.30, 'triangle', 0.046, i * 0.10)); }
};

/* ---------------- röst ---------------- */

function speak(str, now) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}

/* ---------------- bakgrund ---------------- */
function drawBakgrund() {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.78);
  g.addColorStop(0, COL.sky1); g.addColorStop(1, COL.sky2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // sol uppe till vänster (stjärnorna sitter till höger)
  const sr = clamp(Math.min(W, H) * 0.045, 15, 38), sy = H * 0.135;
  // Kottens hörn (80 × 80 uppe till vänster) ska vara tomt: når glorian upp i det flyttas solen åt höger
  const sx = sy - sr * 1.8 < 84 ? Math.max(W * 0.085, 84 + sr * 1.8) : W * 0.085;
  ctx.globalAlpha = 0.85;
  el(sx, sy, sr * 1.8, sr * 1.8, 'rgba(255,236,160,.35)');
  ctx.globalAlpha = 1;
  el(sx, sy, sr, sr, COL.sun);
  el(sx - sr * 0.28, sy - sr * 0.28, sr * 0.42, sr * 0.42, 'rgba(255,255,255,.45)');

  // moln
  const m = (cx, cy, s, a) => {
    ctx.globalAlpha = a;
    el(cx, cy, s, s * 0.62, '#ffffff');
    el(cx - s * 0.85, cy + s * 0.12, s * 0.62, s * 0.42, '#ffffff');
    el(cx + s * 0.9, cy + s * 0.14, s * 0.58, s * 0.4, '#ffffff');
    ctx.globalAlpha = 1;
  };
  m(W * 0.42 + Math.sin(G.t * 0.09) * 10, H * 0.12, clamp(W * 0.055, 18, 46), 0.85);
  m(W * 0.78 + Math.sin(G.t * 0.07 + 2) * 8, H * 0.235, clamp(W * 0.042, 14, 36), 0.6);

  // kullar
  ctx.fillStyle = '#b9d9a3';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.60);
  ctx.quadraticCurveTo(W * 0.30, H * 0.53, W * 0.60, H * 0.60);
  ctx.quadraticCurveTo(W * 0.82, H * 0.65, W, H * 0.58);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = COL.grass;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.72);
  ctx.quadraticCurveTo(W * 0.35, H * 0.66, W * 0.70, H * 0.72);
  ctx.quadraticCurveTo(W * 0.88, H * 0.755, W, H * 0.72);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  // bäcken — en blå slinga till vänster om bordet
  const bx = L.portrait ? W * 0.10 : W * 0.10;
  const by0 = L.portrait ? H * 0.60 : H * 0.70;
  ctx.save();
  ctx.fillStyle = COL.water;
  ctx.beginPath();
  ctx.moveTo(bx - W * 0.10, by0);
  ctx.bezierCurveTo(bx + W * 0.04, by0 + H * 0.03, bx + W * 0.02, by0 + H * 0.13, bx + W * 0.07, H);
  ctx.lineTo(bx - W * 0.14, H);
  ctx.bezierCurveTo(bx - W * 0.13, by0 + H * 0.12, bx - W * 0.17, by0 + H * 0.03, bx - W * 0.10, by0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const yy = by0 + H * (0.04 + i * 0.055) + Math.sin(G.t * 1.3 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(bx - W * 0.055 + i * 4, yy);
    ctx.quadraticCurveTo(bx - W * 0.02, yy + 5, bx + W * 0.005, yy - 1);
    ctx.stroke();
  }
  ctx.restore();

  // träd i bakkanten
  const trad = (x, y, s) => {
    rect(x - s * 0.09, y - s * 0.55, s * 0.18, s * 0.55, COL.trunk);
    el(x, y - s * 0.78, s * 0.42, s * 0.40, '#7fb86a');
    el(x - s * 0.22, y - s * 0.62, s * 0.28, s * 0.26, '#8fc77a');
    el(x + s * 0.24, y - s * 0.66, s * 0.26, s * 0.24, '#6fa95c');
  };
  trad(W * 0.90, H * 0.63, clamp(W * 0.16, 60, 150));
  trad(W * 0.70, H * 0.60, clamp(W * 0.11, 44, 110));
  if (!L.portrait) trad(W * 0.44, H * 0.60, clamp(W * 0.10, 40, 100));
}

/* ---------------- stubbe, bord ---------------- */
function drawStubbe() {
  const w = L.stubW, h = clamp(H * 0.16, 40, 120);
  const x = L.jx - w / 2, y = L.stubTop;
  rect(x, y, w, h, COL.trunk);
  rect(x + w * 0.12, y, w * 0.12, h, 'rgba(255,255,255,.10)');
  el(L.jx, y, w / 2, w * 0.20, COL.wood);
  el(L.jx, y, w * 0.34, w * 0.13, COL.woodL);
  ctx.strokeStyle = COL.woodD; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(L.jx, y, w * 0.24, w * 0.095, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawBord() {
  const x0 = L.tableX0, x1 = L.tableX1, y = L.tableTop;
  const th = clamp(H * 0.028, 10, 24);
  const legH = H - y - th + 2;
  // ben
  rect(x0 + (x1 - x0) * 0.08, y + th, clamp(W * 0.035, 12, 30), legH, COL.woodD);
  rect(x1 - (x1 - x0) * 0.08 - clamp(W * 0.035, 12, 30), y + th, clamp(W * 0.035, 12, 30), legH, COL.woodD);
  // skiva
  rect(x0, y, x1 - x0, th, COL.wood);
  rect(x0, y, x1 - x0, th * 0.32, COL.woodL);
  rect(x0, y + th * 0.7, x1 - x0, th * 0.3, COL.woodD);
  // mörk skarv
  ctx.strokeStyle = 'rgba(117,83,42,.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x0 + (x1 - x0) * 0.42, y + 2); ctx.lineTo(x0 + (x1 - x0) * 0.42, y + th - 2); ctx.stroke();
}

/* ---------------- kärlens former ---------------- */
function vesselGeom(v, i) {
  const vs = L.vs, cx = L.vx[i], base = L.vBase;
  let w, h;
  if (v.typ === 'glas') { w = vs * 0.54; h = vs; }
  else if (v.typ === 'smal') { w = vs * 0.36; h = vs * 1.26; }
  else if (v.typ === 'vid') { w = vs * 0.86; h = vs * 0.60; }
  else { w = vs * 0.58; h = vs * 0.86; }
  return { cx, base, w, h, x: cx - w / 2, y: base - h, r: w * 0.16 };
}

function drawVessel(v, i, hot) {
  const g = vesselGeom(v, i);
  const wall = Math.max(2.5, g.w * 0.045);
  const ix = g.x + wall, iy = g.y + wall * 0.7;
  const iw = g.w - wall * 2, ih = g.h - wall * 1.7;
  const frac = clamp(v.shown / Math.max(1, v.kap), 0, 1);

  // skugga på bordet
  el(g.cx, g.base + 2, g.w * 0.56, g.w * 0.11, 'rgba(90,70,40,.16)');

  // glasets insida
  ctx.save();
  roundRectPath(ix, iy, iw, ih, Math.max(2, g.r * 0.7));
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.42)';
  ctx.fillRect(ix, iy, iw, ih);
  // vatten
  if (frac > 0.001) {
    const wh = ih * frac;
    const wy = iy + ih - wh;
    ctx.fillStyle = COL.water;
    ctx.beginPath();
    ctx.moveTo(ix, iy + ih);
    ctx.lineTo(ix, wy + Math.sin(G.t * 2.2 + i) * 1.6);
    for (let k = 0; k <= 8; k++) {
      const tx = ix + (iw * k) / 8;
      ctx.lineTo(tx, wy + Math.sin(G.t * 2.2 + i + k * 0.7) * 2.2);
    }
    ctx.lineTo(ix + iw, iy + ih);
    ctx.closePath();
    ctx.fill();
    // ljus yta
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fillRect(ix, wy + 2, iw, Math.max(2, wh * 0.10));
    // bubblor
    if (G.pour && G.pour.i === i) {
      for (let b = 0; b < 5; b++) {
        const by = iy + ih - 8 - ((G.t * 90 + b * 37) % Math.max(10, wh));
        el(ix + iw * (0.22 + 0.55 * ((b * 0.37) % 1)), by, 2.2, 2.2, 'rgba(255,255,255,.65)');
      }
    }
  }
  ctx.restore();

  // glasets kant och botten
  ctx.strokeStyle = COL.glassEdge; ctx.lineWidth = Math.max(2, g.w * 0.03);
  roundRectPath(g.x, g.y, g.w, g.h, g.r);
  ctx.stroke();
  ctx.fillStyle = COL.glass;
  ctx.globalAlpha = 0.35;
  roundRectPath(g.x, g.y, g.w, g.h, g.r);
  ctx.fill();
  ctx.globalAlpha = 1;
  // glans
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(2, g.w * 0.035);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(g.x + g.w * 0.19, g.y + g.h * 0.26);
  ctx.lineTo(g.x + g.w * 0.19, g.y + g.h * 0.62);
  ctx.stroke();

  // ring när glaset ska få mer (puls)
  if (hot) {
    const p = 1 + 0.05 * Math.sin(G.t * 5);
    ctx.strokeStyle = 'rgba(247,201,72,.95)'; ctx.lineWidth = 4;
    roundRectPath(g.x - 7 * p, g.y - 7 * p, g.w + 14 * p, g.h + 14 * p, g.r + 6);
    ctx.stroke();
  }

  // antal klunkar som små prickar på en liten skylt under glaset
  const n = v.amount;
  if (n > 0) {
    const dr = clamp(g.w * 0.075, 2.6, 6.5);
    const gap = dr * 2.7;
    const maxPer = 4;
    const rows = Math.ceil(n / maxPer);
    const cols = Math.min(maxPer, n);
    const pw = (cols - 1) * gap + dr * 2 + 8;
    const phh = (rows - 1) * dr * 2.4 + dr * 2 + 6;
    const py = g.base + 6;
    rr(g.cx - pw / 2, py, pw, phh, Math.min(phh / 2, 9));
    ctx.fillStyle = 'rgba(255,250,243,.82)'; ctx.fill();
    ctx.strokeStyle = 'rgba(79,151,182,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    for (let k = 0; k < n; k++) {
      const rowK = Math.floor(k / maxPer), colK = k % maxPer;
      const rowN = Math.min(maxPer, n - rowK * maxPer);
      const x = g.cx - (rowN - 1) * gap / 2 + colK * gap;
      const y = py + phh / 2 + (rowK - (rows - 1) / 2) * dr * 2.4;
      el(x, y, dr, dr, COL.waterD);
    }
  }

  return { kind: 'karl', id: 'glas' + i, cx: g.cx, cy: g.y + g.h * 0.55, x: g.x - 12, y: g.y - 12, w: g.w + 24, h: g.h + 24 };
}

/* ---------------- kannan ---------------- */
function drawKanna() {
  const jw = L.js * 0.84, jh = L.js;
  const cx = L.jx, base = L.jBase;
  const bodyY = base - jh * 0.80;
  const bodyW = jw, bodyH = jh * 0.80;
  const frac = clamp(G.kvarShown / Math.max(1, G.kanna), 0, 1);
  const sken = G.screen === 'intro';

  // skugga
  el(cx, base + 2, jw * 0.52, jw * 0.10, 'rgba(90,70,40,.16)');

  // handtag (bakom kroppen)
  ctx.strokeStyle = COL.glassEdge; ctx.lineWidth = Math.max(4, jw * 0.075); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx + bodyW * 0.50, bodyY + bodyH * 0.40, bodyH * 0.20, -Math.PI * 0.55, Math.PI * 0.5);
  ctx.stroke();

  // kropp
  const bx = cx - bodyW / 2, by = bodyY;
  ctx.save();
  roundRectPath(bx, by, bodyW, bodyH, bodyW * 0.22);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.45)';
  ctx.fillRect(bx, by, bodyW, bodyH);
  if (frac > 0.002) {
    const wh = bodyH * frac;
    const wy = by + bodyH - wh;
    ctx.fillStyle = COL.water;
    ctx.beginPath();
    ctx.moveTo(bx, by + bodyH);
    ctx.lineTo(bx, wy);
    for (let k = 0; k <= 8; k++) {
      const tx = bx + (bodyW * k) / 8;
      ctx.lineTo(tx, wy + Math.sin(G.t * 2 + k * 0.8) * 2.6);
    }
    ctx.lineTo(bx + bodyW, by + bodyH);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.32)';
    ctx.fillRect(bx, wy + 3, bodyW, Math.max(3, wh * 0.06));
  }
  ctx.restore();

  // kroppens kant + glans
  ctx.strokeStyle = COL.glassEdge; ctx.lineWidth = Math.max(2.5, jw * 0.025);
  roundRectPath(bx, by, bodyW, bodyH, bodyW * 0.22); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = Math.max(3, jw * 0.05);
  ctx.beginPath();
  ctx.moveTo(bx + bodyW * 0.16, by + bodyH * 0.22);
  ctx.lineTo(bx + bodyW * 0.16, by + bodyH * 0.70);
  ctx.stroke();

  // hals och mynning
  const nw = bodyW * 0.46, nx = cx - nw / 2, ny = base - jh;
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  roundRectPath(nx, ny, nw, jh * 0.24, nw * 0.18); ctx.fill();
  ctx.strokeStyle = COL.glassEdge; ctx.lineWidth = Math.max(2.5, jw * 0.025);
  roundRectPath(nx, ny, nw, jh * 0.24, nw * 0.18); ctx.stroke();

  // pip (ut mot vänster)
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.beginPath();
  ctx.moveTo(nx, ny + jh * 0.02);
  ctx.lineTo(nx - nw * 0.55, ny - jh * 0.02);
  ctx.lineTo(nx - nw * 0.55, ny + jh * 0.09);
  ctx.lineTo(nx, ny + jh * 0.14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = COL.glassEdge; ctx.lineWidth = Math.max(2, jw * 0.022); ctx.stroke();

  // liten blomma på kannan (dekoration)
  const fx = cx + bodyW * 0.22, fy = by + bodyH * 0.30;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    el(fx + Math.cos(a) * jw * 0.045, fy + Math.sin(a) * jw * 0.045, jw * 0.036, jw * 0.036, '#f3b0a0');
  }
  el(fx, fy, jw * 0.032, jw * 0.032, COL.star);

  if (sken) {
    const p = 1 + 0.04 * Math.sin(G.t * 4);
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3;
    roundRectPath(bx - 6 * p, by - 6 * p, bodyW + 12 * p, bodyH + 12 * p, bodyW * 0.24);
    ctx.stroke();
  }

  return { x: bx - nw * 0.6, y: by, w: bodyW + nw, h: jh, mouth: { x: nx - nw * 0.42, y: ny + jh * 0.015 } };
}

/* ---------------- vattenstråle ---------------- */
function drawStralar() {
  const p = G.pour;
  if (!p) return;
  const t = clamp((G.t - p.t0) / p.dur, 0, 1);
  const a = p.fran;
  const g = vesselGeom(G.glas[p.i], p.i);
  const toX = g.cx, toY = g.y + 4;
  const up = p.upp;
  const fromY = up ? toY - 6 : a.y;
  const toY2 = up ? a.y : toY;
  const f = up ? toX : a.x, fy = up ? toY : fromY;
  ctx.save();
  ctx.globalAlpha = 0.85 * Math.sin(Math.PI * clamp(t, 0, 1)) + 0.15;
  ctx.strokeStyle = up ? COL.waterD : COL.water;
  ctx.lineWidth = Math.max(4, g.w * 0.10);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(f, fy);
  ctx.quadraticCurveTo((f + toX) / 2 + (up ? -g.w * 0.25 : g.w * 0.25), (fy + toY2) / 2 - jhStrale(g), toX, toY2 + (up ? 0 : 6));
  ctx.stroke();
  // stänk
  ctx.fillStyle = COL.waterL;
  for (let k = 0; k < 4; k++) {
    const tt = 0.3 + k * 0.17;
    const sx = f + (toX - f) * tt;
    const sy = fy + (toY2 - fy) * tt - Math.sin(Math.PI * tt) * jhStrale(g) * 0.6;
    el(sx + Math.sin(G.t * 20 + k) * 3, sy, 2.2, 2.2, 'rgba(255,255,255,.75)');
  }
  ctx.restore();
}
function jhStrale(g) { return Math.max(10, g.h * 0.22); }

/* ---------------- HUD ---------------- */
function drawHud() {
  text('Vattenkannan', Math.max(W * 0.035, 76), L.titleY, L.titleFs, COL.ink, 'left');
  for (let i = 0; i < 4; i++) {
    const x = L.starX0 + i * L.starGap;
    const on = i < G.stars;
    starPath(x, L.titleY, L.starR);
    ctx.fillStyle = on ? COL.star : 'rgba(63,58,52,.13)';
    ctx.fill();
    if (on) {
      ctx.strokeStyle = COL.starD; ctx.lineWidth = 1.6; ctx.stroke();
    }
  }
}

function drawTips() {
  const r = RUNDOR[Math.min(G.runda, RUNDOR.length - 1)];
  const str = G.fri ? 'Häll hur mycket du vill!' : r.tips;
  const fs = clamp(Math.min(W * 0.026, H * 0.026), 10, 17);
  const y = L.titleY + L.titleFs * 1.25;
  text(str, W / 2, y, fs, 'rgba(63,58,52,.62)');
}

/* ---------------- Kotten ---------------- */
function drawKotten(x, feet, size, wave) {
  if (!window.KOTTEN) return;
  ctx.save();
  el(x, feet - size * 0.02, size * 0.26, size * 0.055, 'rgba(60,80,50,.20)');
  KOTTEN.drawAtFeet(ctx, x, feet, size, { wave: !!wave });
  ctx.restore();
}

function drawVidare(cx, cy, r, typ, tint) {
  const p = 1 + 0.035 * Math.sin(G.t * 6.2);
  el(cx, cy + r * 0.10, r * 1.02, r * 0.98, 'rgba(60,80,50,.16)');
  el(cx, cy, r * p, r * p, tint || COL.mint);
  el(cx, cy, r * p * 0.88, r * p * 0.88, 'rgba(255,255,255,.22)');
  if (typ === 'play') {
    tri([cx - r * 0.24, cy - r * 0.36], [cx - r * 0.24, cy + r * 0.36], [cx + r * 0.40, cy], '#fffaf3');
  } else {
    ctx.strokeStyle = '#fffaf3'; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.40, -0.5, Math.PI * 1.55); ctx.stroke();
    const a = Math.PI * 1.55, px = cx + Math.cos(a) * r * 0.40, py = cy + Math.sin(a) * r * 0.40;
    const tx = -Math.sin(a), ty = Math.cos(a);
    const nx = -ty, ny = tx;
    tri([px + tx * r * 0.20, py + ty * r * 0.20],
      [px - tx * r * 0.04 + nx * r * 0.16, py - ty * r * 0.04 + ny * r * 0.16],
      [px - tx * r * 0.04 - nx * r * 0.16, py - ty * r * 0.04 - ny * r * 0.16], '#fffaf3');
  }
  return { kind: 'knapp', id: typ === 'play' ? 'start' : 'igen', x: cx - r * p - 10, y: cy - r * p - 10, w: (r * p + 10) * 2, h: (r * p + 10) * 2, cx: cx, cy: cy };
}

/* ---------------- skärmar ---------------- */
function drawIntro() {
  drawBord();
  drawStubbe();
  const kh = drawKanna();
  G.hits.push({ kind: 'kanna', id: 'kanna', ...kh });
  G.glas.forEach((v, i) => G.hits.push(drawVessel(v, i, false)));

  // mörk toning så texten syns
  ctx.fillStyle = 'rgba(255,253,247,.80)';
  const pw = clamp(W * 0.74, 250, 580), ph = clamp(H * 0.34, 150, 250);
  const px = W / 2 - pw / 2, py = px < 84 ? Math.max(H * 0.085, 88) : H * 0.085; // nedanför Kottens hörn
  rr(px, py, pw, ph, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(123,203,182,.6)'; ctx.lineWidth = 3; ctx.stroke();

  const tfs = clamp(pw * 0.13, 20, 46);
  text('Vattenkannan', W / 2, py + ph * 0.26, tfs, COL.ink);
  const sfs = clamp(pw * 0.048, 10, 18);
  text('Häll lika mycket i båda glasen', W / 2, py + ph * 0.54, sfs, COL.dim);
  text('Tryck på ett glas', W / 2, py + ph * 0.74, sfs * 0.95, 'rgba(63,58,52,.55)');

  const br = clamp(Math.min(W, H) * 0.085, 28, 62);
  G.hits.push(drawVidare(L.btnX, L.btnY, br, 'play', COL.mint));

  drawKotten(L.kx, L.ky, L.ks, true);
}

function drawSpel() {
  drawBord();
  drawStubbe();
  const kh = drawKanna();
  G.hits.push({ kind: 'kanna', id: 'kanna', ...kh });
  G.glas.forEach((v, i) => {
    const hot = G.hintV === i;
    G.hits.push(drawVessel(v, i, hot));
  });
  drawStralar();
  drawHud();
  drawTips();
  drawKotten(L.kx, L.ky, L.ks, G.klar ? true : false);

  if (G.klar) {
    const t = clamp((G.t - G.klar.t0) / 0.35, 0, 1);
    const fs = clamp(W * 0.038, 16, 34);
    ctx.globalAlpha = t;
    const str = 'Lika mycket!';
    const pw = mw(str, fs) + fs * 1.6, ph = fs * 1.9;
    rr(W / 2 - pw / 2, L.titleY + fs * 1.5, pw, ph, 16);
    ctx.fillStyle = 'rgba(255,253,247,.94)'; ctx.fill();
    ctx.strokeStyle = COL.mintD; ctx.lineWidth = 3; ctx.stroke();
    text(str, W / 2, L.titleY + fs * 1.5 + ph / 2, fs, COL.ink);
    ctx.globalAlpha = 1;
  }
}

function drawFest() {
  drawStubbe();
  drawKanna();
  drawHud();

  const pw = clamp(W * 0.74, 250, 580), ph = clamp(H * 0.34, 150, 250);
  const px = W / 2 - pw / 2, py = px < 84 ? Math.max(H * 0.085, 88) : H * 0.085; // nedanför Kottens hörn
  rr(px, py, pw, ph, 22);
  ctx.fillStyle = 'rgba(255,253,247,.94)'; ctx.fill();
  ctx.strokeStyle = 'rgba(123,203,182,.7)'; ctx.lineWidth = 3; ctx.stroke();
  text('Fyra glas!', W / 2, py + ph * 0.26, clamp(pw * 0.12, 20, 42), COL.ink);
  text('Bra jobbat!', W / 2, py + ph * 0.48, clamp(pw * 0.07, 13, 24), COL.dim);
  text('Tryck på glasen och lek!', W / 2, py + ph * 0.68, clamp(pw * 0.046, 10, 17), 'rgba(63,58,52,.55)');

  const br = clamp(Math.min(W, H) * 0.085, 28, 62);
  G.hits.push(drawVidare(W / 2, py + ph + br * 1.4, br, 'igen', COL.coral));
  drawKotten(L.kx, L.ky, L.ks, true);
}

/* ---------------- spelregler ---------------- */
function nyRunda(tyst) {
  const r = RUNDOR[Math.min(G.runda, RUNDOR.length - 1)];
  G.kanna = r.kanna;
  G.kvar = r.kanna;
  G.kvarShown = r.kanna;
  G.glas = r.v.map(typ => ({ typ, amount: 0, shown: 0, kap: r.kanna }));
  G.klar = null; G.pour = null; G.hintT = 0; G.hintV = -1; G.olikaSagd = false;
  G.screen = 'spel';
  layout();
  report('round_start');
  if (!tyst) {
    speak(G.runda === 2 ? ROST.olikaGlas : ROST.mal, true);
    if (G.runda === 2) setTimeout(() => speak(ROST.mal), 2600);
  }
}

function start() {
  audio(); SND.tryck();
  G.runda = 0; G.stars = 0; G.fri = false; G.conf = [];
  nyRunda(false);
}

function hallTill(i) {
  if (G.klar) return;
  const v = G.glas[i];
  if (!v) return;
  if (G.kvar > 0 && v.amount >= v.kap) {
    SND.tryck(); speak('Glaset är fullt!'); return;
  }
  if (G.kvar > 0) {
    G.kvar--;
    v.amount++;
    G.pour = { i, t0: G.t, dur: 0.42, fran: kannansMynning(), upp: false };
    SND.hall();
    if (G.kvar === 0) setTimeout(() => speak(ROST.tom), 700);
    const n = v.amount;
    if (n >= 1 && n <= 8) setTimeout(() => speak(TAL[n]), 260);
    G.hintT = 0; G.hintV = -1;
    kollaKlar();
    return;
  }
  // kannan är tom: tryck på ett glas som har vatten = häll tillbaka en klunk
  if (v.amount > 0) {
    v.amount--;
    G.kvar++;
    G.pour = { i, t0: G.t, dur: 0.42, fran: kannansMynning(), upp: true };
    SND.tillbaka();
    speak(ROST.tillbaka);
    G.hintT = 0; G.hintV = -1;
    return;
  }
  SND.tryck();
  speak(ROST.hjalp);
}

function kannansMynning() {
  const jw = L.js * 0.84, jh = L.js;
  const nx = L.jx - jw * 0.23;
  return { x: nx - jw * 0.20, y: L.jBase - jh + jh * 0.10 };
}

function kollaKlar() {
  const a = G.glas[0].amount, b = G.glas[1].amount;
  if (G.kvar === 0 && a === b && !G.klar) {
    G.klar = { t0: G.t, nasta: G.t + 2.6 };
    G.stars = Math.min(4, G.stars + 1);
    if (!G.fri) report('round_done', G.olikaSagd ? 0 : 100);
    SND.blom();
    speak(ROST.lika, true);
    for (let k = 0; k < 26; k++) {
      G.conf.push({
        x: W / 2 + (Math.random() - 0.5) * W * 0.5, y: H * 0.30 + (Math.random() - 0.5) * H * 0.2,
        vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 260 - 80, a: Math.random() * 6,
        va: (Math.random() - 0.5) * 8, s: 5 + Math.random() * 7, liv: 1,
        col: [COL.mint, COL.star, COL.coral, COL.water, '#ffffff'][k % 5]
      });
    }
    return;
  }
  if (G.kvar === 0 && a !== b && !G.olikaSagd) {
    G.olikaSagd = true;
    if (!G.fri) report('hint');
    SND.tryck();
    speak(ROST.olika);
    G.hintT = 0;
    G.hintV = a > b ? 0 : 1;
  }
}

function nastaRunda() {
  G.runda++;
  if (G.runda >= RUNDOR.length) {
    G.screen = 'fest';
    G.fri = false;
    speak(ROST.fest, true);
    SND.win();
    for (let k = 0; k < 40; k++) {
      G.conf.push({
        x: Math.random() * W, y: -20 - Math.random() * H * 0.3,
        vx: (Math.random() - 0.5) * 160, vy: 120 + Math.random() * 180, a: Math.random() * 6,
        va: (Math.random() - 0.5) * 6, s: 5 + Math.random() * 8, liv: 1,
        col: [COL.mint, COL.star, COL.coral, COL.water, '#ffffff'][k % 5]
      });
    }
    layout();
    return;
  }
  nyRunda(false);
}

function friLek() {
  G.fri = true;
  G.screen = 'spel';
  G.klar = null;
  G.kvar = 8; G.kanna = 8; G.kvarShown = 8;
  G.glas = [{ typ: 'glas', amount: 0, shown: 0, kap: 8 }, { typ: 'vid', amount: 0, shown: 0, kap: 8 }];
  G.stars = 4;
  layout();
  speak(ROST.fri, true);
}

/* ---------------- uppdatering ---------------- */
function update(dt) {
  G.t += dt;
  if (W !== window.innerWidth || H !== window.innerHeight) resize();

  // mjuka nivåer
  const k = Math.min(1, dt * 9);
  G.kvarShown += (G.kvar - G.kvarShown) * k;
  G.glas.forEach(v => { v.shown += (v.amount - v.shown) * k; });

  // konfetti
  for (const c of G.conf) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 420 * dt; c.a += c.va * dt;
    c.liv -= dt * 0.5;
  }
  G.conf = G.conf.filter(c => c.liv > 0 && c.y < H + 40);

  // strålen tar slut
  if (G.pour && G.t - G.pour.t0 > G.pour.dur) G.pour = null;

  // klart → nästa runda
  if (G.klar && G.t > G.klar.nasta) {
    if (G.fri) { G.klar = null; return; }
    G.klar = null;
    nastaRunda();
    return;
  }

  // hjälp om barnet tänker länge
  if (G.screen === 'spel' && !G.klar && !G.fri) {
    G.hintT += dt;
    if (G.hintT > 9 && G.hintV < 0) {
      const a = G.glas[0].amount, b = G.glas[1].amount;
      if (G.kvar > 0) {
        G.hintV = a <= b ? 0 : 1;
        speak('Häll i det glaset som har minst.');
        report('hint');
      }
      G.hintT = 0;
    } else if (G.hintT > 9 && G.hintV >= 0) {
      G.hintV = -1;
      G.hintT = 0;
    }
  }

  // fri lek: kannan fylls på från bäcken när den är tom
  if (G.fri && G.kvar === 0 && !G.pour) {
    G.kvar = 8;
    SND.gluck();
  }
}

/* ---------------- inmatning ---------------- */
function hit(x, y) {
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

function onDown(x, y) {
  audio();
  const h = hit(x, y);
  if (G.screen === 'intro') {
    if (h && h.kind === 'knapp') { start(); return; }
    if (h && h.kind === 'kanna') { SND.gluck(); speak(ROST.mal); return; }
    SND.tryck();
    return;
  }
  if (G.screen === 'fest') {
    if (h && h.kind === 'knapp') { friLek(); return; }
    SND.tryck();
    return;
  }
  if (h && h.kind === 'karl') {
    hallTill(parseInt(String(h.id).slice(4), 10));
    return;
  }
  if (h && h.kind === 'kanna') {
    SND.gluck();
    speak(G.fri ? ROST.fri : ROST.mal);
    return;
  }
  SND.tryck();
}

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  const r = cv.getBoundingClientRect();
  onDown(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointerup', (e) => e.preventDefault());
cv.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------------- loop ---------------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    update(dt);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    G.hits = [];
    drawBakgrund();
    if (G.screen === 'intro') drawIntro();
    else if (G.screen === 'spel') drawSpel();
    else drawFest();
    for (const c of G.conf) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.a);
      ctx.globalAlpha = Math.min(1, c.liv);
      ctx.fillStyle = c.col;
      ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s * 0.6);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } catch (e) {
    window.__errs.push(e.message);
  }
  requestAnimationFrame(frame);
}

/* ---------------- start ---------------- */
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
G.glas = RUNDOR[0].v.map(typ => ({ typ, amount: 0, shown: 0, kap: RUNDOR[0].kanna }));

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__vk = {
  state() {
    return {
      screen: G.screen, runda: G.runda, kanna: G.kanna, kvar: G.kvar,
      glas: G.glas.map(v => ({ typ: v.typ, amount: v.amount })),
      stars: G.stars, klar: !!G.klar, fri: G.fri,
      hits: G.hits.map(h => h.id), errs: window.__errs.slice(), size: [W, H]
    };
  },
  start() { start(); return this.state(); },
  hall(i) { hallTill(i); return this.state(); },
  tap(id) {
    const h = G.hits.find(k => k.id === id);
    if (!h) return null;
    onDown(h.cx !== undefined ? h.cx : h.x + h.w / 2, h.cy !== undefined ? h.cy : h.y + h.h / 2);
    return this.state();
  },
  snabba(sek) { G.t += sek; return this.state(); },
  nästa() { G.klar = null; nastaRunda(); return this.state(); },
  fri() { friLek(); return this.state(); }
};