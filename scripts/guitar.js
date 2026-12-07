var cv = document.getElementById('c');
var ctx = cv.getContext('2d');
var wrap = document.getElementById('wrap');
var msgEl = document.getElementById('msg');
var scoreEl = document.getElementById('score');
var sharpsBox = document.getElementById('sharps');
var engBox = document.getElementById('english');
var ssmBox = document.getElementById('ssm');
var resetBtn = document.getElementById('reset');
var SAMPLER = "dummy";
// ---------- constants ----------
var OPEN = [64, 59, 55, 50, 45, 40]; // MIDI of open strings, top string (high e) first
var STR_IDX = [4, 11, 7, 2, 9, 4]; // pitch class of each open string (for labels)
var STR_WIDTH = [1, 1.3, 1.7, 2.2, 2.8, 3.4];
var LETTER = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]; // letter index (C=0 ... B=6) per pitch class
var IS_SHARP = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
var LOW = 40,
  HIGH = 76,
  FRETS = 12; // E2 ... E5 (open low E to 12th fret of high e)
var NAMES = {
  pt: ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'],
  en: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
};
var TXT = {
  pt: {
    ask: 'Qual é a nota na pauta? Clique nela no braço.',
    askSsm: 'Qual é a nota na pauta? Toque-a na corda destacada.',
    wrongString: function(n) {
      return 'Nota certa (' + n + '), mas na corda errada. Use a corda destacada.';
    },
    ok: function(n) {
      return 'Correto! Essa nota é ' + n + '.';
    },
    bad: function(n) {
      return 'Errado: você tocou ' + n + '. Tente de novo.';
    },
    score: function(c, t) {
      return 'Acertos: ' + c + ' · Tentativas: ' + t;
    },
    sharps: 'Incluir sustenidos',
    ssm: 'Modo corda específica',
    reset: 'Zerar estatísticas',
    open: 'solta',
    foot: 'Copyrights 2026 Varanda Labs Inc.',
    title: 'Treino de notas no violão',
    lang: 'pt-BR'
  },
  en: {
    ask: 'Which note is on the staff? Click it on the fretboard.',
    askSsm: 'Which note is on the staff? Play it on the highlighted string.',
    wrongString: function(n) {
      return 'Right note (' + n + '), but on the wrong string. Use the highlighted string.';
    },
    ok: function(n) {
      return 'Correct! That is ' + n + '.';
    },
    bad: function(n) {
      return 'Wrong: that was ' + n + '. Try again.';
    },
    score: function(c, t) {
      return 'Correct: ' + c + ' · Tries: ' + t;
    },
    sharps: 'Include sharps',
    ssm: 'Specific string mode',
    reset: 'Reset stats',
    open: 'open',
    foot: 'Copyrights 2026 Varanda Labs Inc.',
    title: 'Guitar Note Trainer',
    lang: 'en'
  }
};
// Treble clef: cubic Bezier segments [P0, P1, P2, P3, width0, width1] in staff-space units
// (origin = bottom staff line, y up). Each one becomes a variable-width calligraphic stroke.
var CLEF = [
  [
    [-0.55, -1.7],
    [-0.55, -2.5],
    [0.0, -2.9],
    [0.35, -2.5], 0.10, 0.17
  ],
  [
    [0.35, -2.5],
    [0.55, -2.25],
    [0.5, -1.9],
    [0.5, -1.5], 0.17, 0.17
  ],
  [
    [0.5, -1.5],
    [0.52, 0.0],
    [0.54, 1.5],
    [0.55, 3.0], 0.17, 0.17
  ],
  [
    [0.55, 3.0],
    [0.5, 3.9],
    [0.05, 4.5],
    [0.2, 5.1], 0.17, 0.14
  ],
  [
    [0.2, 5.1],
    [0.3, 5.6],
    [0.8, 5.8],
    [0.95, 4.9], 0.14, 0.22
  ],
  [
    [0.95, 4.9],
    [1.0, 4.2],
    [0.85, 3.8],
    [0.7, 3.35], 0.22, 0.2
  ],
  [
    [0.7, 3.35],
    [0.3, 2.9],
    [-1.05, 2.8],
    [-1.0, 1.2], 0.2, 0.12
  ],
  [
    [-1.0, 1.2],
    [-0.95, 0.1],
    [-0.4, -0.45],
    [0.25, -0.4], 0.12, 0.3
  ],
  [
    [0.25, -0.4],
    [0.95, -0.35],
    [1.35, 0.5],
    [1.15, 1.3], 0.3, 0.34
  ],
  [
    [1.15, 1.3],
    [0.95, 2.1],
    [0.3, 2.45],
    [-0.1, 2.0], 0.34, 0.12
  ],
  [
    [-0.1, 2.0],
    [-0.5, 1.55],
    [-0.35, 0.7],
    [0.25, 0.8], 0.12, 0.24
  ]
];
var CLEF_POLYS = [];
// ---------- state ----------
var W = 0,
  H = 0,
  dpr = 1; // canvas size in CSS pixels, device pixel ratio
var geo = null; // last computed layout
var lang = 'pt';
var target = null; // MIDI pitch (sounding) of the current note
var targetStr = null; // required string in specific string mode (0 = high e), else null
var last = null; // last clicked position {s, f, ok}
var hover = null; // position under the pointer {s, f}
var locked = false; // true while waiting for the next note after a right answer
var correct = 0,
  tries = 0;
var msgFn = function() {
  return '';
};
var msgCls = '';
//loadSAMPLER();
// ---------- small helpers ----------
function L() {
  return TXT[lang];
}

function N() {
  return NAMES[lang];
}
// diatonic step index of the written note (guitar is written an octave above sounding)
function diatonic(m) {
  var w = m + 12;
  return LETTER[w % 12] + 7 * (Math.floor(w / 12) - 1);
}

function line(x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
// All (string, fret) positions on the 12-fret board that produce a given MIDI pitch.
function positionsOf(m) {
  var out = [],
    s, f;
  for (s = 0; s < 6; s++) {
    f = m - OPEN[s];
    if (f >= 0 && f <= FRETS) out.push({
      s: s,
      f: f
    });
  }
  return out;
}
// TODO: implement sound playback. `note` is the sounding MIDI pitch of the target
// (e.g. 64 = E4, the open high e string). Called whenever a new target note is chosen.
function playNote(note) {
  if (typeof SAMPLER == "string") {
    loadSAMPLER();
  } else {
    var n = midiToNoteName(note);
    SAMPLER.triggerAttack(n);
    console.log("MIDI code " + note + ", note: " + n);
  }
}
// ---------- messages, score, language ----------
function setMsg(fn, cls) {
  msgFn = fn;
  msgCls = cls;
  msgEl.textContent = fn();
  msgEl.className = cls;
}

function updateScore() {
  scoreEl.textContent = L().score(correct, tries);
}

function applyLang() {
  lang = engBox.checked ? 'en' : 'pt';
  document.documentElement.lang = L().lang;
  document.title = L().title;
  document.getElementById('sharpsTxt').textContent = L().sharps;
  document.getElementById('ssmTxt').textContent = L().ssm;
  //document.getElementById('foot').textContent = L().foot;
  resetBtn.textContent = L().reset;
  msgEl.textContent = msgFn();
  updateScore();
  draw();
}

function loadSAMPLER() {
  SAMPLER = new Tone.Sampler({
    urls: {
      E2: "E2.mp3",
      "F#2": "Fs2.mp3",
      B2: "B2.mp3",
      D3: "D3.mp3",
      E3: "E3.mp3",
      G3: "G3.mp3",
      //A3: "A3.mp3",
      B3: "B3.mp3",
      E4: "E4.mp3",
      "F#4": "Fs4.mp3",
      A4: "A4.mp3",
      C5: "C5.mp3",
    },
    release: 1,
    baseUrl: "res/",
  }).toDestination();
}
var MIDI_LOW = 40; // E2, open low E string
var MIDI_HIGH = 83; // B5, 19th fret of the high e string
var MIDI_NOTE_NAMES = ['E2', 'F2', 'F#2', 'G2', 'G#2', 'A2', 'A#2', 'B2', // 40-47
  'C3', 'C#3', 'D3', 'D#3', 'E3', 'F3', 'F#3', 'G3', 'G#3', 'A3', 'A#3', 'B3', // 48-59
  'C4', 'C#4', 'D4', 'D#4', 'E4', 'F4', 'F#4', 'G4', 'G#4', 'A4', 'A#4', 'B4', // 60-71
  'C5', 'C#5', 'D5', 'D#5', 'E5', 'F5', 'F#5', 'G5', 'G#5', 'A5', 'A#5', 'B5' // 72-83
];

function midiToNoteName(midi) {
  if (midi < MIDI_LOW || midi > MIDI_HIGH) return null; // outside the classical guitar range
  return MIDI_NOTE_NAMES[midi - MIDI_LOW];
}
// ---------- game logic ----------
function pick() {
  var pool = [],
    m, spots;
  for (m = LOW; m <= HIGH; m++) {
    if (sharpsBox.checked || !IS_SHARP[m % 12]) pool.push(m);
  }
  do {
    m = pool[Math.floor(Math.random() * pool.length)];
  } while (m === target && pool.length > 1);
  target = m;
  last = null;
  locked = false;
  targetStr = null;
  if (ssmBox.checked) {
    spots = positionsOf(m); // every string that can play this note
    targetStr = spots[Math.floor(Math.random() * spots.length)].s;
  }
  setMsg(function() {
    return targetStr === null ? L().ask : L().askSsm;
  }, '');
  draw();
  playNote(target);
}

function choose(c) {
  var m, pc, rightStr;
  if (locked || target === null) return;
  m = OPEN[c.s] + c.f;
  pc = m % 12;
  tries++;
  rightStr = (targetStr === null || c.s === targetStr);
  last = {
    s: c.s,
    f: c.f,
    ok: (m === target && rightStr)
  };
  if (last.ok) {
    correct++;
    locked = true;
    setMsg(function() {
      return L().ok(N()[pc]);
    }, 'ok');
    setTimeout(pick, 1100);
  } else if (m === target) {
    setMsg(function() {
      return L().wrongString(N()[pc]);
    }, 'bad');
  } else {
    setMsg(function() {
      return L().bad(N()[pc]);
    }, 'bad');
  }
  updateScore();
  draw();
}

function resetStats() {
  correct = 0;
  tries = 0;
  updateScore();
}
// ---------- layout ----------
function layout() {
  var pad = Math.max(10, W * 0.025);
  var staffH = H * 0.46;
  var s = Math.max(4, Math.min(staffH / 12.5, W / 22)); // staff space
  var top0 = (staffH - 12.3 * s) / 2;
  var bottomLineY = top0 + 7.8 * s; // E4 line
  var avail = H - staffH;
  var sp = Math.max(8, Math.min(avail * 0.95 / 7.5, 48)); // string spacing
  var boardTop = staffH + (avail - 7.5 * sp) / 2;
  var y0 = boardTop + 0.7 * sp; // high e string
  var openZone = Math.max(30, Math.min(56, W * 0.07));
  var nutX = pad + openZone,
    endX = W - pad;
  var fretX = [],
    n;
  for (n = 0; n <= FRETS; n++) {
    fretX.push(nutX + (endX - nutX) * (1 - Math.pow(2, -n / 12)) * 2);
  }
  return {
    pad: pad,
    s: s,
    bottomLineY: bottomLineY,
    sp: sp,
    y0: y0,
    openZone: openZone,
    nutX: nutX,
    endX: endX,
    fretX: fretX
  };
}
// ---------- drawing: staff ----------
function buildClef() {
  var i, j, seg, p0, p1, p2, p3, w0, w1, n, t, u, w, x, y, dx, dy, len, left, right;
  CLEF_POLYS = [];
  for (i = 0; i < CLEF.length; i++) {
    seg = CLEF[i];
    p0 = seg[0];
    p1 = seg[1];
    p2 = seg[2];
    p3 = seg[3];
    w0 = seg[4];
    w1 = seg[5];
    n = 40;
    left = [];
    right = [];
    for (j = 0; j <= n; j++) {
      t = j / n;
      u = 1 - t;
      w = w0 + (w1 - w0) * t;
      x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
      y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
      dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
      dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
      len = Math.sqrt(dx * dx + dy * dy) || 1;
      dx /= len;
      dy /= len;
      left.push([x - dy * w / 2, y + dx * w / 2]);
      right.push([x + dy * w / 2, y - dx * w / 2]);
    }
    CLEF_POLYS.push(left.concat(right.reverse()));
  }
}

function drawClef(cx, by, s) {
  var i, j, poly, sg;
  ctx.save();
  ctx.translate(cx, by);
  ctx.scale(s, -s); // y up, 1 unit = 1 staff space
  ctx.fillStyle = '#14181b';
  for (i = 0; i < CLEF_POLYS.length; i++) { // filled one by one so overlaps never cancel
    poly = CLEF_POLYS[i];
    ctx.beginPath();
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (j = 1; j < poly.length; j++) ctx.lineTo(poly[j][0], poly[j][1]);
    ctx.closePath();
    ctx.fill();
  }
  for (i = 0; i < CLEF.length; i++) { // round joints between segments
    sg = CLEF[i];
    ctx.beginPath();
    ctx.arc(sg[0][0], sg[0][1], sg[4] / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(-0.55, -1.7, 0.24, 0, Math.PI * 2);
  ctx.fill(); // ball terminal
  ctx.restore();
}

function drawSharp(x, y, s) {
  ctx.strokeStyle = '#14181b';
  ctx.lineCap = 'butt';
  ctx.lineWidth = s * 0.1;
  line(x - 0.2 * s, y - 1.0 * s, x - 0.2 * s, y + 1.2 * s);
  line(x + 0.2 * s, y - 1.2 * s, x + 0.2 * s, y + 1.0 * s);
  ctx.lineWidth = s * 0.22;
  line(x - 0.45 * s, y - 0.15 * s, x + 0.45 * s, y - 0.5 * s);
  line(x - 0.45 * s, y + 0.55 * s, x + 0.45 * s, y + 0.2 * s);
}

function drawStaff(g) {
  var pad = g.pad,
    s = g.s,
    by = g.bottomLineY;
  var i, e, ly, d, y, nx, midY, x;
  ctx.strokeStyle = '#14181b';
  ctx.lineWidth = Math.max(1, s * 0.09);
  ctx.lineCap = 'butt';
  for (i = 0; i < 5; i++) line(pad, by - i * s, W - pad, by - i * s);
  line(pad, by - 4 * s, pad, by);
  drawClef(pad + 2.1 * s, by, s);
  if (target === null) return;
  d = diatonic(target);
  y = by - (d - 30) * s / 2;
  nx = Math.max(pad + 2.1 * s + 5 * s, pad + (W - 2 * pad) * 0.55);
  ctx.lineWidth = Math.max(1, s * 0.1);
  for (e = 28; e >= d; e -= 2) { // ledger lines below the staff
    ly = by - (e - 30) * s / 2;
    line(nx - s, ly, nx + s, ly);
  }
  for (e = 40; e <= d; e += 2) { // ledger lines above the staff
    ly = by - (e - 30) * s / 2;
    line(nx - s, ly, nx + s, ly);
  }
  ctx.fillStyle = '#14181b';
  ctx.save();
  ctx.translate(nx, y);
  ctx.rotate(-0.35);
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.66, s * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  midY = by - 2 * s;
  ctx.lineWidth = Math.max(1, s * 0.11);
  if (d < 34) {
    x = nx + 0.62 * s;
    line(x, y, x, Math.min(y - 3.4 * s, midY));
  } else {
    x = nx - 0.62 * s;
    line(x, y, x, Math.max(y + 3.4 * s, midY));
  }
  if (IS_SHARP[target % 12]) drawSharp(nx - 1.7 * s, y, s);
}
// ---------- drawing: fretboard ----------
function cellX(g, f) {
  return f === 0 ? (g.pad + g.nutX) / 2 : (g.fretX[f - 1] + g.fretX[f]) / 2;
}

function dot(g, c, fill, text) {
  var r = Math.min(g.sp * 0.4, g.openZone * 0.32);
  var x = cellX(g, c.f),
    y = g.y0 + c.s * g.sp;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (text) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold ' + Math.max(8, r * 0.7) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
  }
}

function drawBoard(g) {
  var pad = g.pad,
    nutX = g.nutX,
    endX = g.endX,
    y0 = g.y0,
    sp = g.sp;
  var openZone = g.openZone,
    fretX = g.fretX;
  var top = y0 - 0.7 * sp,
    bot = y0 + 5.7 * sp;
  var inlays = [3, 5, 7, 9, 12];
  var i, j, n, cx, ks, hi, nm;
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  ctx.fillRect(pad, top, openZone - 4, bot - top);
  ctx.fillStyle = '#6e4a2e';
  ctx.fillRect(nutX, top, endX - nutX, bot - top);
  ctx.fillStyle = 'rgba(240,228,200,0.55)';
  for (i = 0; i < inlays.length; i++) {
    n = inlays[i];
    cx = (fretX[n - 1] + fretX[n]) / 2;
    ks = (n === 12) ? [1.5, 3.5] : [2.5];
    for (j = 0; j < ks.length; j++) {
      ctx.beginPath();
      ctx.arc(cx, y0 + ks[j] * sp, sp * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = '#c9ced1';
  ctx.lineWidth = 2;
  for (n = 1; n <= FRETS; n++) line(fretX[n], top, fretX[n], bot);
  ctx.fillStyle = '#efe9d8';
  ctx.fillRect(nutX - 3, top, 5, bot - top);
  for (i = 0; i < 6; i++) {
    hi = (i === targetStr);
    ctx.strokeStyle = hi ? '#ff9f1c' : (i < 3 ? '#e6e9ea' : '#d6b36f');
    ctx.lineWidth = hi ? STR_WIDTH[i] + 2 : STR_WIDTH[i];
    if (hi) {
      ctx.shadowColor = '#ff9f1c';
      ctx.shadowBlur = 8;
    }
    line(pad + openZone * 0.55, y0 + i * sp, endX, y0 + i * sp);
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = '#4b555b';
  ctx.font = Math.max(8, sp * 0.3) + 'px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  for (i = 0; i < 6; i++) {
    nm = N()[STR_IDX[i]];
    ctx.fillText((lang === 'en' && i === 0) ? nm.toLowerCase() : nm, pad + 2, y0 + i * sp);
  }
  ctx.textAlign = 'center';
  ctx.font = Math.max(9, sp * 0.36) + 'px system-ui, sans-serif';
  ctx.fillText(L().open, pad + openZone / 2, bot + sp * 0.55);
  for (n = 1; n <= FRETS; n++) ctx.fillText(String(n), cellX(g, n), bot + sp * 0.55);
  if (hover && !locked) dot(g, hover, 'rgba(255,255,255,0.4)');
  if (last) dot(g, last, last.ok ? '#1f9d55' : '#d64541', N()[(OPEN[last.s] + last.f) % 12]);
}

function draw() {
  if (!W) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#f8f9f7';
  ctx.fillRect(0, 0, W, H);
  geo = layout();
  drawStaff(geo);
  drawBoard(geo);
}
// ---------- events ----------
function resize() {
  dpr = window.devicePixelRatio || 1;
  W = wrap.clientWidth;
  H = wrap.clientHeight;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  draw();
}

function cellAt(e) {
  var r = cv.getBoundingClientRect();
  var x = e.clientX - r.left,
    y = e.clientY - r.top,
    g = geo;
  var si, f;
  if (!g || x < g.pad || x > g.endX) return null;
  si = Math.round((y - g.y0) / g.sp);
  if (si < 0 || si > 5) return null;
  f = 0;
  if (x >= g.nutX) {
    f = 1;
    while (f < FRETS && x > g.fretX[f]) f++;
  }
  return {
    s: si,
    f: f
  };
}

function onPointerMove(e) {
  hover = cellAt(e);
  draw();
}

function onPointerLeave() {
  hover = null;
  draw();
}

function onPointerDown(e) {
  var c = cellAt(e);
  if (e.pointerType !== 'mouse') hover = null;
  if (c) {
    choose(c);
  } else {
    if (target != null) {
      playNote(target);
    }
  }
}
// ---------- init ----------
function init() {
  cv.addEventListener('pointermove', onPointerMove);
  cv.addEventListener('pointerleave', onPointerLeave);
  cv.addEventListener('pointerdown', onPointerDown);
  sharpsBox.addEventListener('change', pick);
  ssmBox.addEventListener('change', pick);
  engBox.addEventListener('change', applyLang);
  resetBtn.addEventListener('click', resetStats);
  new ResizeObserver(resize).observe(wrap);
  window.addEventListener('resize', resize);
  engBox.checked = false;
  buildClef();
  resize();
  pick();
  applyLang();
}
init();