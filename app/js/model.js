'use strict';
/* The project, undo, joints and in-betweens. Nothing in this file draws.

   Project P: { name, w, h, fps, tw, bg, frames, clips, images, sounds }
   Frame:     { o: [objects, back to front], tw, ez, hold, cam, shake, snd }
   Object:    { id, k: 'fig' | 'text' | 'say' | 'img' | 'clip', x, y, r, s, fx, a, c, j, ... }
              fx is 1, or -1 when mirrored. Other numbers make it wider or narrower. j joins it to a dot on another object: { o: id, n: dot }.
   Dot:       { i: id, p: parent dot, a: angle from the parent stick, l: length, w: thickness, t: shape, c, st, pin }
              looks: w2 end thickness, rs and re round ends, v sides, td lean, up flipped, oc edge color, ho hollow, g second color, gm where it runs, al solid, bs bend style
              moves: lk locked, ka keeps its angle, ss squishes the still parts that hang on it when it is stretched, ns is a still part that keeps its shape, fl swings behind, to another dot it reaches for, pc how far along
   Effects on an object are only stored when they are used. FXD holds what they are otherwise. */
const APP = 'Stickify', TAU = Math.PI * 2;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI, lerp = (a, b, t) => a + (b - a) * t;
const clone = o => structuredClone(o);
let idN = 0; const newId = (k = 'o') => k + Date.now().toString(36) + (idN++).toString(36);
const near = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; }; // -PI..PI

/* ---------- 2x3 matrices ---------- */
const I6 = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const inv = m => { const d = m[0] * m[3] - m[1] * m[2] || 1e-9; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const sizeOf = m => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));

/* ---------- joints ---------- */
function pose(o) { // every dot in the figure's own space, with the direction of its stick
  const R = {}; let far = false; const run = () => { for (const n of o.n) { const q = n.p && R[n.p]; if (!q) { R[n.i] = { x: 0, y: 0, a: 0 }; continue; } const T = n.to && R[n.to]; if (n.to) far = true; if (T) { const dx = T.x - q.x, dy = T.y - q.y, k = n.pc ?? 1; R[n.i] = { x: q.x + dx * k, y: q.y + dy * k, a: dx || dy ? Math.atan2(dy, dx) : q.a + n.a, ex: T.x, ey: T.y }; continue; } const a = q.a + n.a; R[n.i] = { x: q.x + Math.cos(a) * n.l, y: q.y + Math.sin(a) * n.l, a }; } };
  run(); if (far) { run(); run(); } return R; // sticks that reach for another dot need to know where it ended up
}
const objOf = (fr, id) => fr.o.find(o => o.id === id), dotOf = (o, i) => o.n?.find(n => n.i === i), kids = (o, i) => o.n.filter(n => n.p === i);
function holder(fr, o, d) { // the space a joined object lives in
  const q = o.j && d < 9 && objOf(fr, o.j.o); if (!q || !q.n) return I6; const p = pose(q)[o.j.n]; if (!p) return I6; const c = Math.cos(p.a), s = Math.sin(p.a); return mul(matOf(fr, q, d + 1), [c, s, -s, c, p.x, p.y]);
}
function matOf(fr, o, d = 0) { const c = Math.cos(o.r) * o.s, s = Math.sin(o.r) * o.s, own = [c * o.fx, s * o.fx, -s, c, o.x, o.y]; return o.j ? mul(holder(fr, o, d), own) : own; }
function setMat(fr, o, M) { // place an object so that it ends up at M on the page
  const m = o.j ? mul(inv(holder(fr, o, 0)), M) : M, s = Math.hypot(m[2], m[3]) || 1e-6, r = Math.atan2(-m[2], m[3]); o.x = m[4]; o.y = m[5]; o.s = s; o.fx = (m[0] * Math.cos(r) + m[1] * Math.sin(r)) / s; o.r = r + Math.round((o.r - r) / TAU) * TAU;
}
const dotsAt = (fr, o) => { const M = matOf(fr, o), R = pose(o), P = {}; for (const k in R) P[k] = ap(M, R[k].x, R[k].y); return P; };
const under = (fr, o, ids) => { for (let q = o, d = 0; q?.j && d < 9; d++) { q = objOf(fr, q.j.o); if (q && ids.includes(q.id)) return true; } return false; }; // is it carried by one of these?
function unjoin(fr, o) { if (!o.j) return; const M = matOf(fr, o); o.j = null; setMat(fr, o, M); }
function joinTo(fr, o, id, n) { if (id === o.id || under(fr, objOf(fr, id), [o.id])) return false; const M = matOf(fr, o); o.j = { o: id, n }; setMat(fr, o, M); return true; }

function steady(o, R, ...skip) { // sticks that keep their angle turn back to where they pointed in R
  if (!o.n.some(n => n.ka)) return; const A = {}; for (const n of o.n) { const b = A[n.p] || 0; if (n.ka && n.p && !skip.includes(n.i)) n.a = near(R[n.i].a - b); A[n.i] = n.p ? b + n.a : 0; }
}
function squish(o, n, k) { // smart stretch: the still parts that hang on n follow its pull. What lies along the pull changes length, what lies across it stays
  const A = pose(o)[n.i].a, go = (p, was, now) => { for (const c of kids(o, p)) { if (c.to) continue; const a = was + c.a; let b = a; if (c.lk) { if (!c.ns) { const x = Math.cos(a - A), y = Math.sin(a - A), f = Math.hypot(x * k, y) || 1e-6; b = A + Math.atan2(y, x * k); if (c.b) c.b = clamp(c.b * Math.hypot(y * k, x) / f, -20, 20); c.l *= f; } go(c.i, a, b); } c.a = near(b - now); } }; go(n.i, A, A);
}
function lengthen(o, n, l) { const k = l / n.l; n.l = l; if (n.ss && isFinite(k) && k > 0) { if (n.b) n.b = clamp(n.b / k, -20, 20); squish(o, n, k); } }
function aim(o, i, x, y, how = {}) { // point a dot at x, y (figure space). Its children come along, unless how.alone.
  const n = dotOf(o, i), R = pose(o), q = R[n.p]; if (!q || n.to) return; const dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy); if (d < .5) return; const was = n.a; n.a = near(Math.atan2(dy, dx) - q.a); if (how.alone) for (const c of kids(o, i)) c.a = near(c.a - (n.a - was)); if (how.stretch || n.st) lengthen(o, n, Math.max(2, d)); steady(o, R, i);
}
function pull(o, i, x, y) { // bend the two sticks above a dot so that it reaches x, y, like an elbow or a knee
  const n = dotOf(o, i), b = n && dotOf(o, n.p); if (!b?.p || n.to || b.to) return aim(o, i, x, y); const R = pose(o), q = R[b.p], A = b.l, B = n.l, dx = x - q.x, dy = y - q.y, d = clamp(Math.hypot(dx, dy), Math.abs(A - B) + .01, A + B - .01), side = Math.sin(n.a) < 0 ? -1 : 1;
  const u = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), v = Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1)); b.a = near(Math.atan2(dy, dx) - u * side - q.a); n.a = near((Math.PI - v) * side); steady(o, R, i, b.i);
}
function trail(fr, o, was) { // hair and cloth lag behind when the figure moves. was: where the dots were on the page
  for (const n of o.n) { if (!n.fl || !n.p) continue; const M = matOf(fr, o), R = pose(o)[n.i], now = ap(M, R.x, R.y), dx = was[n.i][0] - now[0], dy = was[n.i][1] - now[1], d = Math.hypot(dx, dy), k = d ? Math.min(.6, n.l * sizeOf(M) * 1.1 / d) : 0; if (k) aim(o, n.i, ...ap(inv(M), now[0] + dx * k, now[1] + dy * k)); }
}
const pinned = (fr, o, skip) => { if (!o.n?.some(n => n.pin)) return []; const P = dotsAt(fr, o); return o.n.filter(n => n.pin && n.i !== skip && n.p).map(n => [n.i, P[n.i]]); };
function keepPins(fr, o, pins) { if (!pins.length) return; const I = inv(matOf(fr, o)); for (const [i, p] of pins) if (dotOf(o, i)) pull(o, i, ...ap(I, ...p)); }

/* ---------- in-betweens ---------- */
const EASE = { linear: ['Steady', t => t], inout: ['Slow in and out', t => t * t * (3 - 2 * t)], in: ['Speed up', t => t * t], out: ['Slow down', t => t * (2 - t)] };
const hex = c => { const v = parseInt(c.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; };
const mixCol = (a, b, t) => { if (a === b || !a || !b) return a; const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], t)).toString(16).padStart(2, '0')).join(''); };
const NUMS = ['x', 'y', 'r', 's', 'fx', 'a', 'ow', 'gl', 'size', 'bw', 'tx', 'ty'];
const FXD = { gi: 1, bl: 0, mb: 0, ma: 0, sa: 1, hu: 0, px: 0, ti: 0, sh: 0, sd: 10, sg: 45, sb: 6 }; // glow strength, blur, motion blur and its angle, color strength, color shift, pixels, tint, shadow, its distance, angle and blur
const camOf = fr => fr.cam || { x: P.w / 2, y: P.h / 2, z: 1, r: 0 };
function mix(A, B, t) { // the picture part of the way from frame A to frame B
  if (!t || !B) return A; const out = { ...A, o: A.o.map(o => {
    let q = objOf(B, o.id); if (!q || o.still || q.k !== o.k) return o; const same = o.j?.o === q.j?.o && o.j?.n === q.j?.n; let p = o; if (!same) { p = { ...o, j: null }; q = { ...q, j: null }; setMat(A, p, matOf(A, o)); setMat(B, q, matOf(B, objOf(B, o.id))); p.r = q.r + near(p.r - q.r); }
    const m = { ...p }; for (const k of NUMS) if (typeof p[k] === 'number' && typeof q[k] === 'number') m[k] = lerp(p[k], q[k], t); for (const k in FXD) if (p[k] !== undefined || q[k] !== undefined) m[k] = lerp(p[k] ?? FXD[k], q[k] ?? FXD[k], t); m.c = mixCol(p.c, q.c, t); for (const k of ['oc', 'gc', 'tc', 'sc']) if (p[k] || q[k]) m[k] = mixCol(p[k] || q[k], q[k] || p[k], t);
    if (p.n) { const by = new Map(q.n.map(n => [n.i, n])); m.n = p.n.map(n => { const z = by.get(n.i); if (!z) return n; const e = { ...n, a: n.a + near(z.a - n.a) * t, l: lerp(n.l, z.l, t), w: lerp(n.w, z.w, t), b: lerp(n.b || 0, z.b || 0, t), c: n.c === z.c ? n.c : mixCol(n.c || p.c, z.c || q.c, t) }; if (n.w2 !== undefined) e.w2 = lerp(n.w2, z.w2 ?? n.w2, t); if (n.al !== undefined || z.al !== undefined) e.al = lerp(n.al ?? 1, z.al ?? 1, t); if (n.g && z.g) e.g = mixCol(n.g, z.g, t); return e; }); } return m;
  }) };
  if (A.cam || B.cam) { const a = camOf(A), b = camOf(B); out.cam = { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: a.z * (b.z / a.z) ** t, r: lerp(a.r, b.r, t) }; } if (A.bg && B.bg) out.bg = { c: mixCol(A.bg.c, B.bg.c, t), c2: A.bg.c2 || B.bg.c2 ? mixCol(A.bg.c2 || A.bg.c, B.bg.c2 || B.bg.c, t) : null }; return out;
}
const tweens = fr => fr.tw ?? P.tw, stepsOf = (fr, last) => 1 + (fr.hold || 0) + (last ? 0 : tweens(fr));
function plan(list) { // every picture of the finished film: [frame number, how far to the next, count within the frame]
  const out = []; list.forEach((fr, i) => { const last = i === list.length - 1, h = fr.hold || 0, n = last ? 0 : tweens(fr), e = (EASE[fr.ez] || EASE.linear)[1]; for (let k = 0; k <= h; k++) out.push([i, 0, k]); for (let k = 1; k <= n; k++) out.push([i, e(k / (n + 1)), h + k]); }); return out;
}
const PLANS = new WeakMap(), planOf = l => { let v = PLANS.get(l); if (v?.tw !== P.tw) PLANS.set(l, v = { tw: P.tw, pl: plan(l) }); return v.pl; }; // the same, remembered
const shot = (list, e) => mix(list[e[0]], list[e[0] + 1], e[1]);

/* ---------- editing and undo ----------
   Frames already in history are never changed, only replaced, so a history step costs almost nothing.
   edit() may run many times during one drag: each run starts again from the project as it was before the drag. */
let P = null, HIST = [], hi = -1, OP = null;
const S = { fi: 0, clip: null, sel: [], dot: null, range: null, tool: 'pose', play: null, view: { x: 0, y: 0, z: 1, fit: true } };
const subs = {}, on = (e, f) => { (subs[e] ||= []).push(f); }, bus = (e, x) => { for (const f of subs[e] || []) f(x); };
const frames = () => S.clip ? P.clips[S.clip].frames : P.frames, F = () => frames()[S.fi];
const setFrames = a => { P = S.clip ? { ...P, clips: { ...P.clips, [S.clip]: { ...P.clips[S.clip], frames: a } } } : { ...P, frames: a }; };
const sel = () => S.sel.map(id => objOf(F(), id)).filter(Boolean), one = () => { const a = sel(); return a.length === 1 ? a[0] : null; };
function edit(name, fn, done = true) { // fn(frame) changes a private copy of the current frame
  OP ||= P; P = OP; const a = [...frames()], fr = a[S.fi] = clone(a[S.fi]); setFrames(a); fn(fr); if (done) commit(name); else bus('draw');
}
function editMany(name, which, fn, done = true) { // the same for several frames. which: 'one' | 'on' | 'all' | [from, to]
  OP ||= P; P = OP; const [a, b] = which === 'one' ? [S.fi, S.fi] : which === 'on' ? [S.fi, 1e9] : which === 'all' ? [0, 1e9] : which; setFrames(frames().map((fr, i) => { if (i < a || i > b) return fr; const c = clone(fr); return fn(c, i) === false ? fr : c; })); if (done) commit(name); else bus('draw');
}
function commit(name) { OP = null; HIST.length = hi + 1; HIST.push({ name, P, fi: S.fi, clip: S.clip, sel: [...S.sel] }); if (HIST.length > 300) HIST.shift(); hi = HIST.length - 1; bus('change', name); }
function cancelOp() { if (OP) { P = OP; OP = null; bus('change'); } }
function go(i) { if (i < 0 || i >= HIST.length || S.play) return; OP = null; hi = i; const h = HIST[i]; P = h.P; S.clip = h.clip && P.clips[h.clip] ? h.clip : null; S.fi = clamp(h.fi, 0, frames().length - 1); S.sel = h.sel; S.dot = null; S.range = null; bus('change'); }
function select(ids, dot = null) { S.sel = [...new Set(ids)]; S.dot = dot; bus('select'); }
function seek(i, keep) { S.fi = clamp(i, 0, frames().length - 1); if (!keep) S.range = null; bus('frame'); }
const picked = () => S.range ? [Math.min(...S.range), Math.max(...S.range)] : [S.fi, S.fi];

const newFrame = () => ({ o: [], tw: null, ez: 'linear', hold: 0, cam: null, shake: 0, snd: [], bg: null });
function nextOf(fr) { const f = clone(fr), n = stepsOf(fr); f.snd = []; f.hold = 0; f.shake = 0; delete f.hush; const over = f.o.filter(o => o.k === 'clip' && o.gone && (o.cf || 0) + n >= clipLen(o.clip)).map(o => o.id); if (over.length) removeThings(f, over); for (const o of f.o) if (o.k === 'clip') o.cf = clipAt(o, n); return f; } // what a new frame starts as
const clipLen = id => (P.clips[id] ? planOf(P.clips[id].frames).length : 0) || 1, clipAt = (o, n) => { const T = clipLen(o.clip), v = (o.cf || 0) + (o.stay ? 0 : n); return o.once ? Math.min(v, T - 1) : v % T; };
function addFrame() { const a = [...frames()]; a.splice(S.fi + 1, 0, nextOf(F())); setFrames(a); S.fi++; S.range = null; commit('New frame'); }
function dropFrames(a, b) { const l = frames().filter((_, i) => i < a || i > b); if (!l.length) l.push(newFrame()); setFrames(l); S.fi = clamp(a, 0, l.length - 1); S.range = null; commit('Delete frame'); }
let clipF = null, clipO = null; // copied frames and objects
function pasteFrames() { if (!clipF) return; const l = [...frames()]; l.splice(S.fi + 1, 0, ...clipF.map(clone)); setFrames(l); S.range = [S.fi + 1, S.fi + clipF.length]; S.fi++; commit('Paste frames'); }
function reverseFrames(a, b) { const l = [...frames()]; l.splice(a, b - a + 1, ...l.slice(a, b + 1).reverse()); setFrames(l); commit('Reverse frames'); }
function between(a, b) { const l = [], src = frames(); src.forEach((fr, i) => { l.push(fr); if (i >= a && i < Math.max(b, a + 1) && src[i + 1]) { const m = clone(mix(fr, src[i + 1], .5)); m.snd = []; m.hold = 0; m.shake = 0; delete m.hush; l.push(m); } }); if (l.length === src.length) return false; setFrames(l); S.range = null; commit('Add in-betweens'); return true; }

/* ---------- objects ---------- */
const BASE = { x: 0, y: 0, r: 0, s: 1, fx: 1, a: 1, c: '#14162b', j: null, ow: 0, oc: '#ffffff', gl: 0, gc: '#ffd400' };
const thing = (k, x) => ({ ...BASE, id: newId(), k, name: '', ...x });
function freshIds(list) { const m = {}; for (const o of list) m[o.id] = newId(); return list.map(o => { const c = clone(o); c.id = m[o.id]; if (c.j) { if (m[c.j.o]) c.j.o = m[c.j.o]; else c.j = null; } return c; }); }
function addThing(fr, o) { fr.o.push(o); S.sel = [o.id]; S.dot = null; }
function removeThings(fr, ids) { for (const o of fr.o) if (o.j && ids.includes(o.j.o) && !ids.includes(o.id)) unjoin(fr, o); fr.o = fr.o.filter(o => !ids.includes(o.id)); }
function dropDot(o, i) { const gone = new Set([i]); for (const n of o.n) if (gone.has(n.p)) gone.add(n.i); o.n = o.n.filter(n => !gone.has(n.i)); for (const n of o.n) if (gone.has(n.to)) { delete n.to; delete n.pc; } if (o.f) o.f = o.f.filter(f => !f.n.some(q => gone.has(q))); return gone; }
function splitDot(o, i, id) { // put a new dot in the middle of a stick
  const at = o.n.findIndex(n => n.i === i), n = o.n[at]; if (!n?.p || n.to) return false; const a = { ...n, i: id, l: n.l / 2, b: 0 }, mid = lerp(n.w, n.w2 ?? n.w, .5); delete a.pin; if (n.t === 'trap') { a.w2 = mid; n.w = mid; } n.p = id; n.a = 0; n.l /= 2; n.b = 0; o.n.splice(at, 0, a);
}
function limbOf(o, i) { const keep = new Set([i]); for (const n of o.n) if (keep.has(n.p)) keep.add(n.i); return clone(o.n.filter(n => keep.has(n.i))); } // a stick and everything that hangs on it
function hang(o, L, p, ids) { // the same limb again on another dot. ids: the new names
  const m = Object.fromEntries(L.map((n, k) => [n.i, ids[k]])); L.forEach((n, k) => { const c = { ...clone(n), i: m[n.i], p: k ? m[n.p] : p }; delete c.pin; if (c.to) { if (m[c.to]) c.to = m[c.to]; else { delete c.to; delete c.pc; } } o.n.push(c); });
}
function flipThings(fr, ids, up) { // up: top to bottom instead of left to right
  const L = fr.o.filter(o => ids.includes(o.id) && !under(fr, o, ids)), xs = L.map(o => matOf(fr, o)[up ? 5 : 4]), c = xs.reduce((a, b) => a + b, 0) / (xs.length || 1), G = up ? [1, 0, 0, -1, 0, 2 * c] : [-1, 0, 0, 1, 2 * c, 0]; for (const o of L) setMat(fr, o, mul(G, matOf(fr, o))); }
function newProject(x = {}) { return { app: 'limber', v: 1, name: 'Untitled', w: 1280, h: 720, fps: 24, tw: 2, bg: { k: 'plain', c: '#ffffff' }, frames: [newFrame()], clips: {}, images: {}, sounds: {}, ...x }; }
function open(p, name = 'Open') { P = { ...p, id: p.id || newId('p') }; Object.assign(S, { fi: 0, clip: null, sel: [], dot: null, range: null }); HIST = []; hi = -1; OP = null; S.view.fit = true; commit(name); bus('open'); }
function toClip(a, b) { // turn frames a..b into a clip that plays by itself, and leave it in their place
  const id = newId('clip'), src = frames().slice(a, b + 1).map(clone), name = 'Clip ' + (Object.keys(P.clips).length + 1); P = { ...P, clips: { ...P.clips, [id]: { name, frames: src } } }; const fr = newFrame(), o = thing('clip', { clip: id, cf: 0, name, x: P.w / 2, y: P.h / 2 }); addThing(fr, o); const l = [...frames()]; l.splice(a, b - a + 1, fr); setFrames(l); S.fi = a; S.range = null; commit('Make a clip'); }

/* A project from a file is untrusted: keep only what is known, with sane values. */
/* Before 2.2, figures from older Stick Nodes files came in with the four parts of each color in the wrong order: red held the opacity, the opacity held the red, and green and blue were swapped.
   Dark gray turned into red at 12%. A gray gives it away, because then the wrong opacity is the same number as the wrong green and blue. mend() puts such a figure right and says if it did. */
const byteOf = al => { const v = al * 255, r = Math.round(v); return Math.abs(v - r) < .01 ? r : -1; };
const mixedUp = o => { const L = [...o.n.slice(1), ...(o.f || [])], ff = c => !c || /^#ff/i.test(c); return ff(o.c) && L.every(q => ff(q.c) && ff(q.g) && ff(q.oc)) && L.some(q => q.al !== undefined && q.al < .996 && byteOf(q.al) >= 0 && byteOf(q.al) % 51); }; // might be such a figure, but it has no gray to be sure. Then a person decides
function mend(o, sure) {
  const L = [...o.n.slice(1), ...(o.f || [])], C = q => (q.c || o.c).toLowerCase(), two = (h, i) => h.slice(i, i + 2), num = (h, i) => parseInt(two(h, i), 16), hex = v => v.toString(16).padStart(2, '0'), tell = q => { const h = C(q), r = q.al === undefined ? -1 : byteOf(q.al); return /^#ff/.test(h) && r > 0 && r % 51 && num(h, 3) === r && num(h, 5) === r; };
  if (!sure && !L.some(tell)) return false; const red = new Map(), right = (h, r) => ({ h: '#' + hex(r) + two(h, 5) + two(h, 3), al: num(h, 1) / 255 }), fits = q => /^#ff/.test(C(q)) || (q.al !== undefined && byteOf(q.al) >= 0), base = o.c.toLowerCase(), guess = h => red.get(h) ?? (two(h, 3) === two(h, 5) ? num(h, 3) : 255);
  for (const q of L) if (fits(q)) { const r = q.al === undefined ? 255 : byteOf(q.al); if (r >= 0 && !red.has(C(q))) red.set(C(q), r); }
  for (const q of L) { if (!fits(q)) continue; const h = C(q), r = q.al === undefined ? 255 : byteOf(q.al); if (r < 0) continue; const w = right(h, r); if (q.c) q.c = w.h; if (w.al < .996) q.al = w.al; else delete q.al; for (const k of ['g', 'oc']) if (/^#ff/i.test(q[k] || '')) { const z = q[k].toLowerCase(); q[k] = right(z, guess(z)).h; } }
  if (/^#ff/.test(base)) o.c = right(base, guess(base)).h; return true;
}
function tidy(p) {
  if (p?.app !== 'limber' || !Array.isArray(p.frames) || !p.frames.length) throw Error('This is not a Stickify project.'); const num = (v, d, a = -1e6, b = 1e6) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, col = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d, str = (s, n = 80) => String(s ?? '').slice(0, n), id = s => str(s, 60).replace(/[^\w-]|^__/g, '') || newId();
  const obj = o => { if (!['fig', 'text', 'say', 'img', 'clip'].includes(o?.k)) return null; const q = { ...BASE, id: id(o.id), k: o.k, name: str(o.name), x: num(o.x, 0), y: num(o.y, 0), r: num(o.r, 0), s: num(o.s, 1, .001, 200), fx: num(o.fx, 1, -200, 200) || 1, a: num(o.a, 1, 0, 1), c: col(o.c, BASE.c), ow: num(o.ow, 0, 0, 200), oc: col(o.oc, '#ffffff'), gl: num(o.gl, 0, 0, 200), gc: col(o.gc, '#ffd400'), still: !!o.still, j: o.j?.o ? { o: id(o.j.o), n: str(o.j.n, 40) } : null };
    for (const [k, a, b] of [['gi', 0, 6], ['bl', 0, 200], ['mb', 0, 600], ['ma', -360, 360], ['sa', 0, 4], ['hu', -360, 360], ['px', 0, 200], ['ti', 0, 1], ['sh', 0, 1], ['sd', 0, 600], ['sg', -360, 360], ['sb', 0, 200]]) if (typeof o[k] === 'number' && o[k] !== FXD[k]) q[k] = num(o[k], FXD[k], a, b); if (o.iv) q.iv = true; if (col(o.tc)) q.tc = o.tc; if (col(o.sc)) q.sc = o.sc; if (['add', 'mul'].includes(o.bm)) q.bm = o.bm;
    if (o.k === 'fig') { const seen = new Set(); q.n = (Array.isArray(o.n) ? o.n : []).slice(0, 2000).map((n, i) => { const m = { i: str(n.i, 40), p: i && seen.has(n.p) ? n.p : null, a: num(n.a, 0), l: num(n.l, 10, 0, 1e4), w: num(n.w, 10, 0, 1e3), t: SHAPES[n.t] ? n.t : 'line', c: col(n.c, null), b: num(n.b, 0, -20, 20), z: num(n.z, 0, -9999, 9999) }; for (const k of ['st', 'pin', 'rs', 're', 'up', 'ho', 'lk', 'ka', 'ss', 'ns', 'fl']) if (n[k]) m[k] = true; if (n.w2 !== undefined) m.w2 = num(n.w2, 8, 0, 1e3); if (n.v !== undefined) m.v = Math.round(num(n.v, 5, 3, 64)); if (n.td) m.td = Math.sign(num(n.td, 0)); if (col(n.oc)) m.oc = n.oc; if (col(n.g)) { m.g = n.g; m.gm = [0, 1, 2].includes(n.gm) ? n.gm : 1; } if (n.al !== undefined) m.al = num(n.al, 1, 0, 1); if (n.bs) m.bs = n.bs === 2 ? 2 : 1; if (n.to) { m.to = str(n.to, 40); if (n.pc !== undefined) m.pc = num(n.pc, 1, 0, 1); } if (i && !m.p) m.p = str(o.n[0].i, 40); seen.add(m.i); return m; }); if (!q.n.length) return null; for (const m of q.n) if (m.to && !seen.has(m.to)) { delete m.to; delete m.pc; } q.f = (Array.isArray(o.f) ? o.f : []).slice(0, 600).map(f => { const m = { c: col(f?.c, null), n: (Array.isArray(f?.n) ? f.n : []).filter(i => seen.has(i)).slice(0, 2000) }; if (typeof f?.z === 'number') m.z = num(f.z, 0, -9999, 9999); if (typeof f?.al === 'number') m.al = num(f.al, 1, 0, 1); return m; }).filter(f => f.n.length > 2); if (o.rig) q.rig = str(o.rig, 20); mend(q); }
    if (o.k === 'text' || o.k === 'say') { q.str = str(o.str, 600); q.size = num(o.size, 48, 4, 900); q.font = FONTS.some(f => f[0] === o.font) ? o.font : FONTS[0][0]; if (o.ta === 'l' || o.ta === 'r') q.ta = o.ta; } if (o.k === 'say') { q.bw = num(o.bw, 260, 40, 4000); q.tx = num(o.tx, -60); q.ty = num(o.ty, 140); q.bc = col(o.bc, '#ffffff'); }
    if (o.k === 'img') { q.img = id(o.img); q.iw = num(o.iw, 100, 1, 2e4); q.ih = num(o.ih, 100, 1, 2e4); } if (o.k === 'clip') { q.clip = id(o.clip); q.cf = num(o.cf, 0, 0, 1e6); q.once = !!o.once; if (o.stay) q.stay = true; if (o.gone) q.gone = true; } return q; };
  const frame = f => ({ o: (Array.isArray(f?.o) ? f.o : []).map(obj).filter(Boolean), tw: f?.tw == null ? null : Math.round(num(f.tw, 2, 0, 60)), ez: EASE[f?.ez] ? f.ez : 'linear', hold: Math.round(num(f?.hold, 0, 0, 600)), cam: f?.cam ? { x: num(f.cam.x, 0), y: num(f.cam.y, 0), z: num(f.cam.z, 1, .05, 40), r: num(f.cam.r, 0) } : null, shake: num(f?.shake, 0, 0, 100), snd: (Array.isArray(f?.snd) ? f.snd : []).slice(0, 20).map(s => { const q = { id: id(s?.id), v: num(s?.v, 1, 0, 2) }; if (typeof s?.p === 'number' && s.p !== 1) q.p = num(s.p, 1, .25, 4); if (s?.pan) q.pan = num(s.pan, 0, -1, 1); if (s?.at) q.at = num(s.at, 0, 0, 600); return q; }), bg: col(f?.bg?.c) ? { c: f.bg.c, c2: col(f.bg.c2, null) } : null, ...(f?.hush ? { hush: true } : {}) });
  const out = newProject({ name: str(p.name) || 'Untitled', w: Math.round(num(p.w, 1280, 16, 4096)), h: Math.round(num(p.h, 720, 16, 4096)), fps: Math.round(num(p.fps, 24, 1, 60)), tw: Math.round(num(p.tw, 2, 0, 60)), bg: { k: BACK[p.bg?.k] ? p.bg.k : 'plain', c: col(p.bg?.c, '#ffffff'), ...(col(p.bg?.c2) ? { c2: p.bg.c2 } : {}) }, frames: p.frames.map(frame) });
  for (const [k, c] of Object.entries(p.clips || {})) if (Array.isArray(c?.frames) && c.frames.length) out.clips[id(k)] = { name: str(c.name) || 'Clip', frames: c.frames.map(frame) }; for (const [k, v] of Object.entries(p.images || {})) if (/^data:image\/(png|jpeg|webp|gif);base64,/.test(v)) out.images[id(k)] = v; for (const [k, v] of Object.entries(p.sounds || {})) if (/^data:(audio|video)\/[\w.+-]+(;[\w=.-]+)*;base64,/.test(v?.d)) out.sounds[id(k)] = { n: str(v.n) || 'Sound', d: v.d }; else if (v?.d === '') out.sounds[id(k)] = { n: str(v.n) || 'Sound', d: '' }; // a sound that still has to be found
  const all = [out.frames, ...Object.values(out.clips).map(c => c.frames)]; for (const l of all) for (const f of l) { f.o = f.o.filter(o => o.k !== 'clip' || Object.hasOwn(out.clips, o.clip)); for (const o of f.o) if (o.j && !objOf(f, o.j.o)) o.j = null; for (const o of f.o) if (under(f, o, [o.id])) o.j = null; } return out;
}
