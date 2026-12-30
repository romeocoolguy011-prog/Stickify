'use strict';
/* Drawing: sticks, words, bubbles, pictures, clips, backgrounds and the camera. Nothing here changes the project. */
const SHAPES = { line: 'Rounded segment', flat: 'Segment', circ: 'Circle', oval: 'Ellipse', tri: 'Triangle', trap: 'Trapezoid', poly: 'Polygon', disc: 'Ball', ring: 'Ring', dome: 'Half circle', half: 'Half ellipse', box: 'Block', taper: 'Thins out', grow: 'Gets thicker', none: 'Hidden' };
const FXPIC = {}; // effect pictures, filled in by effects.js
const FONTS = [['Rubik', 'Plain'], ['Bangers', 'Comic'], ['Permanent Marker', 'Marker'], ['Lora', 'Book']];
const fontOf = (o, px) => `${o.font === 'Rubik' ? 600 : 400} ${px}px "${o.font}", system-ui, sans-serif`;
const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); c.g = c.getContext('2d'); return c; };
let artV = 0; // goes up when a picture or font finishes loading, so small previews are drawn again

/* ---------- sticks ---------- */
const bends = n => n.b && ['line', 'flat', 'trap', 'taper', 'grow'].includes(n.t), ROUND = ['disc', 'ring', 'circ', 'poly', 'dome'];
function along(A, B, n, t) { // a point part of the way along a stick, following its bend
  const dx = B.x - A.x, dy = B.y - A.y, b = n.b || 0; if (!b) return [A.x + dx * t, A.y + dy * t]; if (!n.bs) { const cx = (A.x + B.x) / 2 - dy * b, cy = (A.y + B.y) / 2 + dx * b, u = 1 - t; return [u * u * A.x + 2 * u * t * cx + t * t * B.x, u * u * A.y + 2 * u * t * cy + t * t * B.y]; }
  const L = Math.hypot(dx, dy) || .001, h = Math.abs(b) * L / 2, k = b > 0 ? 1 : -1; let u, v; if (n.bs === 1 && h < L / 2) { const a = Math.PI * (1 - t); u = L / 2 * (1 + Math.cos(a)); v = k * h * Math.sin(a); } else { const r = (L * L / 4 + h * h) / (2 * h), c = k * (h - r), a = Math.atan2(-c, -L / 2) - k * 4 * Math.atan2(h, L / 2) * t; u = L / 2 + r * Math.cos(a); v = c + r * Math.sin(a); }
  return [A.x + (dx * u - dy * v) / L, A.y + (dy * u + dx * v) / L];
}
const bendN = n => !n.b ? 1 : n.bs ? 28 : 14;
function stick(g, n, A, B, e) { // from dot A to dot B, made e thicker all round when it is an outline. Fills with the color that is set
  const w = n.w, dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || .001, ux = dx / L, uy = dy / L, mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, b = n.b || 0, at = (u, v) => [A.x + ux * u - uy * v, A.y + uy * u + ux * v]; g.beginPath();
  const shape = (...p) => { p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); if (e) { g.lineWidth = 2 * e; g.stroke(); } };
  switch (n.t) {
    case 'none': return;
    case 'disc': g.arc(mx, my, L / 2 + e, 0, TAU); return g.fill();
    case 'ring': g.lineWidth = w + 2 * e; g.arc(mx, my, Math.max(.5, L / 2 - w / 2), 0, TAU); return g.stroke();
    case 'circ': { const R1 = (L + w) / 2, r = Math.max(0, (L - w) / 2), c = g.fillStyle; if (!e && (n.oc || n.ho) && r > 0) { if (!n.ho) { g.arc(mx, my, r + .3, 0, TAU); g.fill(); g.beginPath(); } if (n.oc && !g.plain) g.fillStyle = n.oc; g.arc(mx, my, R1, 0, TAU); g.arc(mx, my, r, 0, TAU, true); g.fill(); g.fillStyle = c; return; } if (n.oc && !e && !g.plain) g.fillStyle = n.oc; g.arc(mx, my, R1 + e, 0, TAU); if (n.ho && r > e) g.arc(mx, my, r - e, 0, TAU, true); g.fill(); g.fillStyle = c; return; }
    case 'dome': case 'half': { const dome = n.t === 'dome', rx = dome ? L + w : L, ry = dome ? L + w : w / 2, c = at(n.up ? L + (dome ? w / 2 : 0) : dome ? -w / 2 : 0, 0), a = Math.atan2(uy, ux) + (n.up ? Math.PI : 0); g.ellipse(...c, rx, ry, a, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill(); if (e) { g.lineWidth = 2 * e; g.stroke(); } return; }
    case 'poly': { const N = n.v || 5, r = (L + w) / 2; return shape(...Array.from({ length: N }, (_, i) => at(L / 2 + r * Math.cos(i * TAU / N), r * Math.sin(i * TAU / N)))); }
    case 'oval': g.ellipse(mx, my, L / 2 + e, w / 2 + e, Math.atan2(dy, dx), 0, TAU); return g.fill();
    case 'box': { const h = w / 2 + e; g.moveTo(...at(-e, h)); g.lineTo(...at(L + e, h)); g.lineTo(...at(L + e, -h)); g.lineTo(...at(-e, -h)); return g.fill(); }
    case 'tri': { const f = u => n.up ? L - u : u; return shape(at(f(0), w / 2), at(f(L), (n.td || 0) * w / 2), at(f(0), -w / 2)); }
    case 'taper': case 'grow': case 'trap': { const N = bends(n) ? bendN(n) : 1, l = [], r = [], W = n.t === 'taper' ? [w / 2, w * .03] : n.t === 'grow' ? [w * .06, w / 2] : [w / 2, (n.w2 ?? w / 2) / 2], round = n.t !== 'trap', R = t => lerp(W[0], W[1], t) + (round || n.rs || n.re ? e : 0); for (let k = 0; k <= N; k++) { const t = k / N, p = along(A, B, n, t), q = N > 1 ? along(A, B, n, Math.min(1, t + .02)) : [B.x, B.y], o = N > 1 ? along(A, B, n, Math.max(0, t - .02)) : [A.x, A.y], a = Math.atan2(q[1] - o[1], q[0] - o[0]), h = R(t); l.push([p[0] - Math.sin(a) * h, p[1] + Math.cos(a) * h]); r.unshift([p[0] + Math.sin(a) * h, p[1] - Math.cos(a) * h]); }
      [...l, ...r].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); if (round || n.rs) { g.moveTo(A.x + R(0), A.y); g.arc(A.x, A.y, R(0), 0, TAU, true); } if (round || n.re) { g.moveTo(B.x + R(1), B.y); g.arc(B.x, B.y, R(1), 0, TAU, true); } g.fill(); if (e && !round) { g.lineWidth = n.rs || n.re ? 1 : 2 * e; g.stroke(); } return; }
    default: { if (w + 2 * e <= 0) return; const q = n.t === 'flat' ? e : 0; g.lineWidth = w + 2 * e; g.lineCap = n.t === 'flat' ? 'butt' : 'round'; g.moveTo(A.x - ux * q, A.y - uy * q); if (b && n.bs) { const N = bendN(n); for (let k = 0; k <= N; k++) g.lineTo(...along(A, B, n, k / N)); } else if (b) g.quadraticCurveTo(mx - dy * b, my + dx * b, B.x, B.y); else g.lineTo(B.x + ux * q, B.y + uy * q); g.stroke(); }
  }
}
function blend(g, n, A, B, c) { // a stick that fades from one color to another
  const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || .001, mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, h = n.w / 2 / L, x = ROUND.includes(n.t) && n.t !== 'disc' && n.t !== 'ring' ? n.w / 2 / L : 0, q = n.gm === 2 ? g.createRadialGradient(mx, my, 0, mx, my, x ? (L + n.w) / 2 : L / 2) : n.gm === 0 ? g.createLinearGradient(mx + dy * (h + (x && .5)), my - dx * (h + (x && .5)), mx - dy * (h + (x && .5)), my + dx * (h + (x && .5))) : g.createLinearGradient(A.x - dx * x, A.y - dy * x, B.x + dx * x, B.y + dy * x); q.addColorStop(0, c); q.addColorStop(1, n.g); return q;
}
function drawFig(g, o, tint) { // sticks and fills from back to front. Fills without a place of their own go behind everything
  const R = pose(o), D = o.n.filter(n => n.p && n.t !== 'none'), Z = q => q.z ?? (q.i ? 0 : -1e6); if (o.f?.length) D.unshift(...o.f); if (D.some(Z)) D.sort((a, b) => Z(a) - Z(b)); g.lineJoin = 'round';
  const pass = (e, col) => { g.plain = !!(tint || col); for (const n of D) { const c = tint || col || n.c || o.c, al = n.al ?? 1, was = g.globalAlpha; if (al < 1) { if (!al) continue; g.globalAlpha = was * al; } g.fillStyle = g.strokeStyle = c; if (!n.i) { g.beginPath(); n.n.forEach((i, k) => k ? g.lineTo(R[i].x, R[i].y) : g.moveTo(R[i].x, R[i].y)); g.closePath(); g.fill(); if (e) { g.lineWidth = 2 * e; g.stroke(); } } else { const A = R[n.p], q = R[n.i], B = q.ex === undefined ? q : { x: q.ex, y: q.ey }; if (n.g && !g.plain) g.fillStyle = g.strokeStyle = blend(g, n, A, B, c); stick(g, n, A, B, e); } g.globalAlpha = was; } };
  if (o.ow) pass(o.ow, o.oc); pass(0);
}

/* ---------- words ---------- */
const ruler = mkc(1, 1).g, wraps = new Map();
function lines(o) { // the lines of a text or bubble, and how much room they take
  const key = [artV, o.font, o.size, o.k === 'say' ? o.bw : 0, o.str].join('|'); let v = wraps.get(key); if (v) return v; ruler.font = fontOf(o, o.size); const out = [], max = o.k === 'say' ? o.bw - o.size * 1.1 : 1e9;
  for (const par of (o.str || ' ').split('\n')) { let s = ''; for (const wd of par.split(' ')) { const t = s ? s + ' ' + wd : wd; if (s && ruler.measureText(t).width > max) { out.push(s); s = wd; } else s = t; } out.push(s); }
  v = { t: out, w: Math.max(10, ...out.map(s => ruler.measureText(s).width)), h: out.length * o.size * 1.18 }; if (wraps.size > 400) wraps.clear(); wraps.set(key, v); return v;
}
function words(g, o, col, e) { const L = lines(o), h = o.size * 1.18; g.font = fontOf(o, o.size); const x = o.ta === 'l' ? -L.w / 2 : o.ta === 'r' ? L.w / 2 : 0; g.textAlign = o.ta === 'l' ? 'left' : o.ta === 'r' ? 'right' : 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; L.t.forEach((s, i) => { const y = (i - (L.t.length - 1) / 2) * h + o.size * .04; if (e) { g.strokeStyle = e; g.lineWidth = 2 * o.ow; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }); }
function bubble(g, o, grow = 0) { // the outline of a speech bubble with its tail, in one path
  const L = lines(o), w = o.bw / 2 + grow, h = L.h / 2 + o.size * .5 + grow, r = Math.min(w, h, o.size * .9), a = Math.atan2(o.ty / h, o.tx / w), t = Math.min(o.size * .42, w - r, h - r) || 4; g.beginPath(); const side = Math.abs(o.tx / w) > Math.abs(o.ty / h) ? (o.tx > 0 ? 1 : 3) : (o.ty > 0 ? 2 : 0), out = Math.hypot(o.tx / w, o.ty / h) > 1, cx = clamp(Math.cos(a) * w * .8, -w + r + t, w - r - t), cy = clamp(Math.sin(a) * h * .8, -h + r + t, h - r - t);
  g.moveTo(-w + r, -h); if (out && side === 0) { g.lineTo(cx - t, -h); g.lineTo(o.tx, o.ty); g.lineTo(cx + t, -h); } g.lineTo(w - r, -h); g.arcTo(w, -h, w, -h + r, r); if (out && side === 1) { g.lineTo(w, cy - t); g.lineTo(o.tx, o.ty); g.lineTo(w, cy + t); } g.lineTo(w, h - r); g.arcTo(w, h, w - r, h, r); if (out && side === 2) { g.lineTo(cx + t, h); g.lineTo(o.tx, o.ty); g.lineTo(cx - t, h); } g.lineTo(-w + r, h); g.arcTo(-w, h, -w, h - r, r); if (out && side === 3) { g.lineTo(-w, cy + t); g.lineTo(o.tx, o.ty); g.lineTo(-w, cy - t); } g.lineTo(-w, -h + r); g.arcTo(-w, -h, -w + r, -h, r); g.closePath();
}

/* ---------- pictures ---------- */
const PICS = new Map();
function pic(id) { const src = id.startsWith('f-') ? Object.hasOwn(FXPIC, id.slice(2)) && 'data:image/webp;base64,' + FXPIC[id.slice(2)] : P.images[id]; let i = PICS.get(id); if (!i && src) { i = new Image(); i.onload = () => { artV++; bus('draw'); }; i.src = src; PICS.set(id, i); } return i?.complete && i.naturalWidth ? i : null; }
const flats = new Map(); function flat(id, c) { // a picture turned into one color
  const key = id + c, was = flats.get(key); if (was) return was; const i = pic(id); if (!i) return null; const k = mkc(i.naturalWidth, i.naturalHeight); k.g.drawImage(i, 0, 0); k.g.globalCompositeOperation = 'source-in'; k.g.fillStyle = c; k.g.fillRect(0, 0, k.width, k.height); if (flats.size > 90) flats.delete(flats.keys().next().value); flats.set(key, k); return k;
}
const picsReady = () => Promise.all([...Object.keys(P?.images || {}), ...Object.keys(FXPIC).map(k => 'f-' + k)].map(id => { pic(id); return PICS.get(id)?.decode().catch(() => { }); }));

/* ---------- one thing, then a whole frame ---------- */
const pads = []; let lv = 0;
function viaPad(g, fn, how) { // draw on a clean sheet first, so see-through and glowing things do not show their own overlaps
  const { width: w, height: h } = g.canvas, p = pads[lv] ||= mkc(1, 1); if (p.width !== w || p.height !== h) { p.width = w; p.height = h; } else { p.g.setTransform(1, 0, 0, 1, 0, 0); p.g.clearRect(0, 0, w, h); } p.g.setTransform(g.getTransform()); lv++; try { fn(p.g); } finally { lv--; } g.save(); g.setTransform(1, 0, 0, 1, 0, 0); how(g); g.drawImage(p, 0, 0); g.restore();
}
const fancy = o => o.gl > 0 || o.bl > 0 || o.mb > 0 || o.sh > 0 || o.ti > 0 || o.px > 1 || o.iv || o.hu || (o.sa ?? 1) !== 1;
let lite = false; // leave out filters while working, for slow computers
function drawThing(g, fr, o, n = 0, tint, d = 0) {
  if (o.a <= 0 || d > 5) return; if (lite && fancy(o)) o = { ...o, gl: 0, bl: 0, mb: 0, sh: 0, px: 0, hu: 0, sa: 1, iv: false }; const M = matOf(fr, o); if (tint) return body(g, o, n, tint, d, M); const one = o.k === 'img' && (o.ti === 1 || !o.ti); // a picture needs no sheet of its own to be see-through or in one color
  if (fancy(one ? { ...o, ti: 0 } : o) || (!one && (o.a < 1 || o.bm))) return withFx(g, o, n, d, M); const a = g.globalAlpha, c = g.globalCompositeOperation; if (one) { g.globalAlpha = a * o.a; if (o.bm) g.globalCompositeOperation = o.bm === 'mul' ? 'multiply' : 'lighter'; } body(g, o, n, null, d, M); g.globalAlpha = a; g.globalCompositeOperation = c;
}
function body(g, o, n, tint, d, M) {
  g.save(); g.transform(...M);
  if (o.k === 'fig') drawFig(g, o, tint);
  else if (o.k === 'text') words(g, o, tint || o.c, o.ow ? tint || o.oc : null);
  else if (o.k === 'say') { bubble(g, o); g.fillStyle = tint || o.bc; g.fill(); if (o.ow) { g.lineWidth = o.ow; g.lineJoin = 'round'; g.strokeStyle = tint || o.oc; g.stroke(); } if (!tint) words(g, { ...o, ow: 0 }, o.c); }
  else if (o.k === 'img') { const i = tint || o.ti === 1 ? flat(o.img, tint || o.tc || '#ffffff') : pic(o.img); if (i) g.drawImage(i, -o.iw / 2, -o.ih / 2, o.iw, o.ih); else if (!o.img.startsWith('f-')) { g.fillStyle = tint || '#9993'; g.fillRect(-o.iw / 2, -o.ih / 2, o.iw, o.ih); } }
  else if (o.k === 'clip' && P.clips[o.clip]) { const L = P.clips[o.clip].frames, e = planOf(L)[clipAt(o, n)] || [0, 0, 0]; g.translate(-P.w / 2, -P.h / 2); drawAll(g, shot(L, e), e[2], tint, d + 1); }
  g.restore();
}
/* Effects. The thing is drawn on a sheet of its own, just big enough for it, and the sheet is worked on before it goes on the page. */
const sheets = [], sheet = (i, w, h) => { const p = sheets[i] ||= mkc(1, 1); if (p.width < w || p.height < h) { p.width = Math.max(p.width, Math.ceil(w * 1.2)); p.height = Math.max(p.height, Math.ceil(h * 1.2)); } else { p.g.setTransform(1, 0, 0, 1, 0, 0); p.g.globalCompositeOperation = 'source-over'; p.g.globalAlpha = 1; p.g.clearRect(0, 0, w + 2, h + 2); } p.g.imageSmoothingEnabled = true; return p; };
function withFx(g, o, n, d, M) {
  const v = k => o[k] ?? FXD[k], T = g.getTransform(), page = Math.sqrt(Math.abs(T.a * T.d - T.b * T.c)), k = page * sizeOf(M), blur = v('bl') * k, mb = v('mb') * page, gl = o.gl * k, sb = v('sb') * page, sd = v('sd') * page, Q = mul([T.a, T.b, T.c, T.d, T.e, T.f], M), b = boxOf(o, n), pad = 3 + (o.ow || 0) + (o.k === 'fig' ? 2 : 0), c = [[b[0] - pad, b[1] - pad], [b[2] + pad, b[1] - pad], [b[0] - pad, b[3] + pad], [b[2] + pad, b[3] + pad]].map(p => ap(Q, ...p)), far = Math.min(900, 3 * blur + mb + gl * 5 + (o.sh ? sd + 3 * sb : 0)) + 4;
  if (o.k === 'say') c.push(ap(Q, o.tx, o.ty)); const X = c.map(p => p[0]), Y = c.map(p => p[1]), edge = 3 * blur + mb / 2 + 2, x0 = Math.floor(Math.max(Math.min(...X) - edge, -far)), y0 = Math.floor(Math.max(Math.min(...Y) - edge, -far)), W = Math.ceil(Math.min(Math.max(...X) + edge, g.canvas.width + far) - x0), H = Math.ceil(Math.min(Math.max(...Y) + edge, g.canvas.height + far) - y0); if (!(W > 0 && H > 0)) return;
  const at = lv * 3; let p = sheet(at, W, H), g2 = p.g; g2.setTransform(T.a, T.b, T.c, T.d, T.e - x0, T.f - y0); lv++; try { body(g2, o, n, null, d, M); } finally { lv--; } g2.setTransform(1, 0, 0, 1, 0, 0);
  if (v('ti') > 0 && !(o.k === 'img' && o.ti === 1)) { g2.globalCompositeOperation = 'source-atop'; g2.globalAlpha = o.ti; g2.fillStyle = o.tc || '#ffffff'; g2.fillRect(0, 0, W, H); g2.globalAlpha = 1; g2.globalCompositeOperation = 'source-over'; }
  if (v('px') > 1) { const s = Math.max(2, o.px * page), w = Math.ceil(W / s), h = Math.ceil(H / s), q = sheet(at + 1, w, h); q.g.imageSmoothingQuality = 'high'; q.g.drawImage(p, 0, 0, w * s, h * s, 0, 0, w, h); g2.clearRect(0, 0, W, H); g2.imageSmoothingEnabled = false; g2.drawImage(q, 0, 0, w, h, 0, 0, w * s, h * s); g2.imageSmoothingEnabled = true; }
  if (mb > 1) { const N = clamp(Math.ceil(mb / 3), 6, 28), q = sheet(at + 2, W, H), a = rad(v('ma')); q.g.globalCompositeOperation = 'lighter'; q.g.globalAlpha = 1 / N; for (let i = 0; i < N; i++) { const t = i / (N - 1) - .5; q.g.drawImage(p, 0, 0, W, H, Math.cos(a) * mb * t, Math.sin(a) * mb * t, W, H); } q.g.globalAlpha = 1; q.g.globalCompositeOperation = 'source-over'; p = q; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const A = g.globalAlpha * o.a, OFF = g.canvas.width + W + 2000, under = (col, r, dx, dy, al) => { g.globalAlpha = A * clamp(al, 0, 1); g.shadowColor = col; g.shadowBlur = r; g.shadowOffsetX = OFF + dx; g.shadowOffsetY = dy; g.drawImage(p, 0, 0, W, H, x0 - OFF, y0, W, H); }; if (o.bm) g.globalCompositeOperation = o.bm === 'mul' ? 'multiply' : 'lighter';
  if (v('sh') > 0) { const a = rad(v('sg')); under(o.sc || '#000000', sb * 2, Math.cos(a) * sd, Math.sin(a) * sd, o.sh); }
  if (o.gl > 0) for (let i = v('gi'); i > 0; i--) { under(o.gc, gl * 3.4, 0, 0, i); under(o.gc, gl * 1.3, 0, 0, i); }
  g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0; g.globalAlpha = A; const f = (blur > .3 ? `blur(${blur.toFixed(1)}px) ` : '') + (v('sa') !== 1 ? `saturate(${v('sa')}) ` : '') + (o.hu ? `hue-rotate(${o.hu}deg) ` : '') + (o.iv ? 'invert(1)' : ''); if (f) g.filter = f; g.drawImage(p, 0, 0, W, H, x0, y0, W, H); g.restore();
}
function drawAll(g, fr, n, tint, d = 0) { for (const o of fr.o) drawThing(g, fr, o, n, tint, d); }
function boxOf(o, n = 0, d = 0) { // the room a thing takes in its own space
  if (o.k === 'text') { const L = lines(o); return [-L.w / 2, -L.h / 2, L.w / 2, L.h / 2]; } if (o.k === 'say') { const L = lines(o), h = L.h / 2 + o.size * .5; return [-o.bw / 2, -h, o.bw / 2, h]; } if (o.k === 'img') return [-o.iw / 2, -o.ih / 2, o.iw / 2, o.ih / 2];
  let b = [1e9, 1e9, -1e9, -1e9]; const add = (x, y, r) => { b = [Math.min(b[0], x - r), Math.min(b[1], y - r), Math.max(b[2], x + r), Math.max(b[3], y + r)]; };
  if (o.k === 'fig') { const R = pose(o); for (const q of o.n) { const B = R[q.i], A = R[q.p]; if (!A) { add(B.x, B.y, 4); continue; } const E = B.ex === undefined ? B : { x: B.ex, y: B.ey }, L = Math.hypot(E.x - A.x, E.y - A.y), w = q.t === 'none' ? 2 : Math.max(q.w, q.w2 || 0) / 2; if (ROUND.includes(q.t)) add((A.x + E.x) / 2, (A.y + E.y) / 2, q.t === 'dome' ? L * 1.6 + q.w * 1.5 : q.t === 'disc' || q.t === 'ring' ? L / 2 : (L + q.w) / 2); else { add(E.x, E.y, w); add(A.x, A.y, w); if (bends(q)) for (const t of q.bs ? [.12, .3, .5, .7, .88] : [.5]) add(...along(A, E, q, t), w); } } return b; }
  const L = P.clips[o.clip]?.frames || [], e = planOf(L)[clipAt(o, n)], fr = e && shot(L, e); for (const q of fr?.o || []) { if (q.k === 'clip' && d > 3) continue; const M = matOf(fr, q), c = boxOf(q, 0, d + 1), m = ((q.gl || 0) * 3.5 + (q.bl || 0) * 3 + (q.ow || 0)) + (q.mb || 0) / (sizeOf(M) || 1); c[0] -= m; c[1] -= m; c[2] += m; c[3] += m; for (const [x, y] of [[c[0], c[1]], [c[2], c[1]], [c[0], c[3]], [c[2], c[3]]]) { const p = ap(M, x, y); add(p[0] - P.w / 2, p[1] - P.h / 2, 0); } } return b[0] > b[2] ? [-60, -60, 60, 60] : b;
}
function touches(fr, o, x, y, slop) { // is the page point x, y on this thing?
  const M = matOf(fr, o), [px, py] = ap(inv(M), x, y), m = slop / (sizeOf(M) || 1); if (o.k !== 'fig') { const b = boxOf(o); return px > b[0] - m && px < b[2] + m && py > b[1] - m && py < b[3] + m; }
  const R = pose(o); for (const n of o.n) { const A = R[n.p], q0 = R[n.i]; if (!A || n.t === 'none') continue; const B = q0.ex === undefined ? q0 : { x: q0.ex, y: q0.ey }; if (ROUND.includes(n.t)) { const L = Math.hypot(B.x - A.x, B.y - A.y); if (Math.hypot(px - (A.x + B.x) / 2, py - (A.y + B.y) / 2) < (n.t === 'disc' || n.t === 'ring' ? L : L + n.w) / 2 + m) return true; continue; } let was = [A.x, A.y]; const N = bends(n) ? 12 : 1, w = Math.max(n.w, n.w2 || 0) / 2; for (let k = 1; k <= N; k++) { const q = N > 1 ? along(A, B, n, k / N) : [B.x, B.y], dx = q[0] - was[0], dy = q[1] - was[1], t = clamp(((px - was[0]) * dx + (py - was[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (Math.hypot(px - was[0] - dx * t, py - was[1] - dy * t) < w + m) return true; was = q; } }
  for (const f of o.f || []) { ruler.beginPath(); f.n.forEach((i, k) => k ? ruler.lineTo(R[i].x, R[i].y) : ruler.moveTo(R[i].x, R[i].y)); if (ruler.isPointInPath(px, py)) return true; } return false;
}

/* ---------- backgrounds. Each one also covers a page's width on every side, for when the camera pulls back ---------- */
const dice = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BACK = {
  plain: ['Plain color', (g, w, h, c) => all(g, w, h, c)],
  fade: ['Two colors', (g, w, h, c, c2) => { all(g, w, h, c); g.fillStyle = c2 || '#9fc4e8'; g.fillRect(-w, h, 3 * w, h); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, c); q.addColorStop(1, c2 || '#9fc4e8'); g.fillStyle = q; g.fillRect(-w, 0, 3 * w, h); }],
  paper: ['Notebook', (g, w, h, c) => { all(g, w, h, c); g.lineWidth = h / 400; g.strokeStyle = '#4aa3d955'; g.beginPath(); for (let y = -h; y < 2 * h; y += h / 18) { g.moveTo(-w, y); g.lineTo(2 * w, y); } g.stroke(); g.strokeStyle = '#e0453a77'; g.beginPath(); g.moveTo(w * .09, -h); g.lineTo(w * .09, 2 * h); g.stroke(); }],
  grid: ['Squared paper', (g, w, h, c) => { all(g, w, h, c); g.lineWidth = h / 600; g.strokeStyle = '#4aa3d944'; g.beginPath(); const s = h / 18; for (let y = -h; y < 2 * h; y += s) { g.moveTo(-w, y); g.lineTo(2 * w, y); } for (let x = -Math.ceil(w / s) * s; x < 2 * w; x += s) { g.moveTo(x, -h); g.lineTo(x, 2 * h); } g.stroke(); }],
  hills: ['Hills', (g, w, h) => { sky(g, w, h, '#8fd0ee', '#e9f6ef'); g.fillStyle = '#fff6cf'; dot(g, w * .8, h * .2, h * .075); g.fillStyle = '#fffffff0'; for (const [x, y, s] of [[-.6, .2, 1], [.12, .17, 1], [.5, .27, .7], [1.2, .15, 1.1], [1.7, .24, .8]]) for (const [a, b, r] of [[0, 0, .05], [.045, -.02, .06], [.1, 0, .045], [.05, .015, .05]]) dot(g, x * w + a * s * h * 1.6, y * h + b * s * h * 1.4, r * s * h); wave(g, w, h, .66, .07, 1.7, '#a9d6a0'); wave(g, w, h, .74, .05, 2.9, '#7fbf7b'); ground(g, w, h, '#58a45f', '#4a9354'); }],
  beach: ['Beach', (g, w, h) => { sky(g, w, h, '#ff9f7a', '#ffe3b0'); g.fillStyle = '#fff4d8'; dot(g, w * .32, h * .5, h * .11); box(g, w, h, .56, .84, '#2f8fa8'); g.fillStyle = '#ffe3b0aa'; const R = dice(5); for (let i = 0; i < 60; i++) { const y = .57 + R() * .22, s = R() * .12 + .02; g.fillRect((R() * 3 - 1) * w, y * h, s * w, h * .004); } ground(g, w, h, '#f1d59b', '#e0bd7c'); }],
  city: ['City at night', (g, w, h) => { sky(g, w, h, '#101a2e', '#3a4a66'); const R = dice(9); g.fillStyle = '#ffffffb0'; for (let i = 0; i < 90; i++) dot(g, (R() * 3 - 1) * w, (R() * 1.5 - 1) * h, h * .0018 * (1 + R())); g.fillStyle = '#f3efdc'; dot(g, w * .78, h * .18, h * .06); for (const [top, c, win] of [[.38, '#24324c', ''], [.52, '#17223a', '#ffd98a']]) for (let x = -w; x < 2 * w;) { const bw = (.06 + R() * .07) * w, t = (top + R() * .2) * h; g.fillStyle = c; g.fillRect(x, t, bw + 1, h - t); if (win) { g.fillStyle = win; for (let a = x + bw * .15; a < x + bw * .85; a += bw * .19) for (let b = t + h * .025; b < h * .8; b += h * .038) if (R() < .38) g.fillRect(a, b, bw * .09, h * .018); } x += bw; } ground(g, w, h, '#2b3342', '#414b5e'); }],
  dojo: ['Dojo', (g, w, h) => { all(g, w, h, '#e9d9b8'); const s = h * .3; for (let x = -Math.ceil(w / s) * s; x < 2 * w; x += s) { g.fillStyle = '#fbf6e6'; g.fillRect(x + s * .06, h * .17, s * .88, h * .5); g.strokeStyle = '#7a4a2b'; g.lineWidth = h * .006; g.beginPath(); for (let k = 0; k <= 3; k++) { g.moveTo(x + s * (.06 + .2933 * k), h * .17); g.lineTo(x + s * (.06 + .2933 * k), h * .67); } for (let k = 0; k <= 4; k++) { g.moveTo(x + s * .06, h * (.17 + .125 * k)); g.lineTo(x + s * .94, h * (.17 + .125 * k)); } g.stroke(); } g.fillStyle = '#6b3d22'; g.fillRect(-w, h * .1, 3 * w, h * .05); g.fillRect(-w, h * .69, 3 * w, h * .035); g.fillStyle = '#b5322a'; dot(g, w * .5, h * .035, h * .03); ground(g, w, h, '#c78f56', '#b57d46', .725); g.strokeStyle = '#9d6938'; g.lineWidth = h * .003; g.beginPath(); for (let x = -2; x < 3; x += .12) { g.moveTo(w * (.5 + (x - .5) * .6), h * .74); g.lineTo(w * x, h * 1.02); } g.stroke(); }],
  space: ['Space', (g, w, h) => { all(g, w, h, '#0c0d16'); const R = dice(3); for (let i = 0; i < 420; i++) { g.fillStyle = ['#ffffffcc', '#a9d8ff99', '#ffd9c099'][i % 3]; dot(g, (R() * 3 - 1) * w, (R() * 3 - 1) * h, h * .0012 * (1 + R() * 2.4)); } g.fillStyle = '#c8553d'; dot(g, w * .82, h * .24, h * .12); g.fillStyle = '#a8432f'; g.beginPath(); g.ellipse(w * .82, h * .24, h * .12, h * .035, .2, 0, Math.PI); g.fill(); g.strokeStyle = '#f0c987'; g.lineWidth = h * .012; g.beginPath(); g.ellipse(w * .82, h * .24, h * .2, h * .04, -.3, .3, Math.PI + 0.02 - .3); g.stroke(); g.fillStyle = '#8d8f98'; g.beginPath(); g.ellipse(w * .5, h * 1.62, w * 1.5, h * .8, 0, 0, TAU); g.fill(); g.fillStyle = '#75777f'; for (const [x, y, r] of [[.2, .93, .05], [.62, .9, .035], [.84, .96, .06], [-.2, .97, .05], [1.25, 1, .05]]) { g.beginPath(); g.ellipse(w * x, h * y, h * r * 1.7, h * r * .45, 0, 0, TAU); g.fill(); } }],
};
const all = (g, w, h, c) => { g.fillStyle = c; g.fillRect(-w, -h, 3 * w, 3 * h); }, dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }, box = (g, w, h, a, b, c) => { g.fillStyle = c; g.fillRect(-w, a * h, 3 * w, (b - a) * h); };
const sky = (g, w, h, a, b) => { all(g, w, h, a); const q = g.createLinearGradient(0, 0, 0, h * .85); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(-w, 0, 3 * w, h); };
const wave = (g, w, h, y, amp, f, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(-w, h * 2); for (let x = -1; x <= 2.001; x += .02) g.lineTo(x * w, h * (y - amp * Math.sin(x * f * TAU / 2 + f) - amp * .5 * Math.sin(x * f * 4.1))); g.lineTo(2 * w, h * 2); g.fill(); };
const ground = (g, w, h, a, b, y = .84) => { g.fillStyle = a; g.fillRect(-w, y * h, 3 * w, 3 * h); g.fillStyle = b; g.fillRect(-w, y * h, 3 * w, h * .012); };
const drawBack = (g, fr) => fr?.bg ? BACK[fr.bg.c2 ? 'fade' : 'plain'][1](g, P.w, P.h, fr.bg.c, fr.bg.c2) : (BACK[P.bg.k] || BACK.plain)[1](g, P.w, P.h, P.bg.c, P.bg.c2);

/* ---------- the finished picture ---------- */
function lens(fr, W, i = 0) { // page to picture, W wide, through this frame's camera. i makes the shake move
  const c = camOf(fr), k = W / P.w * c.z, H = W * P.h / P.w, s = (fr.shake || 0) * W / P.w, dx = s * Math.sin(i * 12.9898 + 1) , dy = s * Math.sin(i * 78.233 + 2), C = Math.cos(-c.r) * k, D = Math.sin(-c.r) * k; return mul([C, D, -D, C, W / 2 + dx, H / 2 + dy], [1, 0, 0, 1, -c.x, -c.y]);
}
function film(g, W, list, e, i, clear) { // picture i of the film, onto a canvas W wide
  const fr = shot(list, e); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; if (clear) g.clearRect(0, 0, g.canvas.width, g.canvas.height); else { g.fillStyle = fr.bg?.c || P.bg.c; g.fillRect(0, 0, g.canvas.width, g.canvas.height); } g.setTransform(...lens(fr, W, i)); if (!clear) drawBack(g, fr); drawAll(g, fr, e[2]);
}
