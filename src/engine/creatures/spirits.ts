// Espíritos e seres de forma livre: fantasmas (lençol, sombrinha, vela,
// gato da lua), gosmas/bolhas/nuvens/chamas/ondas/vento/geada/gota,
// estrelas e flocos, olho flutuante, guardião cósmico e fadas.
import { Ramp, mkRamp, WHITE } from './core';
import { Ctx, sym, sx, face } from './kit';
import { flame, ears } from './mammals';
import { wing } from './birds';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------------------------------------------------------- fantasmas
export function ghost(x: Ctx) {
  const { g, c, back, st, p } = x;
  const kind = p.kind as string;
  if (kind === 'candle') return candle(x);
  if (kind === 'mooncat') return mooncat(x);
  const cy = lerp(17, 15.5, st), rx = lerp(7, 9, st), ry = lerp(7.5, 9.5, st);
  // rabo/fiapo
  g.group(); g.chain([[16 + rx * 0.3, cy + ry * 0.6, rx * 0.55], [16 + rx * 0.9, cy + ry + 2.5, rx * 0.3], [16 + rx * 1.3, cy + ry + 4.5, 0.6]], c.main);
  // corpo: cúpula com barra ondulada
  g.group();
  g.ellipse(16, cy, rx, ry, c.main);
  g.poly([[16 - rx, cy], [16 + rx, cy], [16 + rx, cy + ry * 0.9]], c.main, { group: g.curGroup, shade: 'flat', tone: 3, paint: false });
  for (let i = 0; i < 4; i++) g.ellipse(16 - rx + rx * 0.25 + i * rx * 0.5, cy + ry * 0.85, rx * 0.28, ry * 0.25, c.main, { group: g.curGroup, tone: 3 });
  g.ellipse(16 - rx * 0.3, cy - ry * 0.4, rx * 0.4, ry * 0.35, c.main, { paint: true, tone: 1 });
  // bracinhos
  sym((s) => { g.group(); g.ellipse(sx(s, rx + 0.4), cy + 1, 1.8, 2.4, c.main, { rot: s * 0.5 }); });
  if (kind === 'umbrella') {
    // sombrinha na cabeça
    g.group();
    const uy = cy - ry + 1.5, ur = lerp(9, 12, st);
    g.poly([[16 - ur, uy + 1], [16 - ur * 0.6, uy - 3.5], [16, uy - 5.5 - st], [16 + ur * 0.6, uy - 3.5], [16 + ur, uy + 1], [16 + ur * 0.5, uy - 0.3], [16, uy + 1], [16 - ur * 0.5, uy - 0.3]], c.acc);
    for (const u of [-0.5, 0.5]) g.line(16, uy - 5, 16 + u * ur, uy, c.acc, 3);
    g.ellipse(16 - ur * 0.5, uy - 1.8, 1.4, 0.9, c.belly, { paint: true, tone: 0 }); g.ellipse(16 + ur * 0.5, uy - 1.8, 1.4, 0.9, c.belly, { paint: true, tone: 0 });
    g.group(); g.ellipse(16, uy - 6.2 - st, 0.9, 0.9, c.acc);
  }
  if (p.fire) flame(x, 16, cy - ry - 1, 2.6);
  if (p.bolt) { g.group(); g.poly([[15, cy - ry - 6], [18.5, cy - ry - 6], [16.6, cy - ry - 3], [19, cy - ry - 3], [14.5, cy - ry + 3], [15.8, cy - ry - 1.5], [13.8, cy - ry - 1.5]], mkRamp('#facc15')); }
  if (p.crescent) { g.group(); g.ellipse(16, cy - ry - 4, 3, 3, mkRamp('#fde68a')); g.ellipse(17.4, cy - ry - 5, 2.4, 2.4, mkRamp('#fde68a'), { paint: true, tone: 4 }); }
  if (back) return;
  face(x, cy - ry * 0.25, rx * 0.6, { kind: st >= 1 ? 'fierce' : 'cute', mouth: st >= 0.5 ? 'grin' : 'open', mouthY: cy + ry * 0.25 });
}

function candle(x: Ctx) {
  const { g, c, back, st } = x;
  const w = lerp(5, 7, st), h = lerp(11, 16, st), base = 28;
  // pires
  g.group(); g.ellipse(16, base, w + 4, 2, mkRamp('#a16207'));
  if (st >= 0.5) { g.group(); g.capsule(16 + w + 3.5, base - 1, 0.8, 16 + w + 4.5, base - 4, 0.8, mkRamp('#a16207')); }
  // vela com cera escorrida
  g.group();
  g.poly([[16 - w, base - 1], [16 - w, base - h], [16 + w, base - h], [16 + w, base - 1]], c.main, { shade: 'bevel' });
  g.ellipse(16, base - h, w, 1.6, c.main, { group: g.curGroup, tone: 1 });
  for (const [dx, len] of [[-w * 0.6, 3], [w * 0.2, 5], [w * 0.7, 2]]) g.capsule(16 + dx, base - h + 0.5, 0.9, 16 + dx, base - h + len, 0.9, c.main, { group: g.curGroup, tone: 0 });
  // chama espiritual (lilás nas fases fantasma)
  g.group(); g.capsule(16, base - h - 0.5, 0.3, 16, base - h - 2, 0.3, mkRamp('#3b2a20'));
  flame(x, 16, base - h - 4 - st, lerp(2.4, 3.6, st), mkRamp(st >= 0.5 ? '#a78bfa' : '#f97316'));
  if (st >= 1) { flame(x, 16 - w - 2, base - h * 0.55, 1.6, mkRamp('#a78bfa')); flame(x, 16 + w + 2, base - h * 0.55, 1.6, mkRamp('#a78bfa')); }
  if (back) return;
  face(x, base - h * 0.62, w * 0.75, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: base - h * 0.62 + 4 });
}

function mooncat(x: Ctx) {
  const { g, c, back } = x;
  // gato-fantasma enrolado numa lua crescente
  g.group(); g.ellipse(16, 16, 13, 13, mkRamp('#fde68a'), { gloss: true });
  // recorta o miolo para virar lua crescente
  g.ellipse(21, 11.5, 11, 11, mkRamp('#fde68a'), { erase: true });
  g.group(); g.chain([[22, 27, 2], [26, 24, 1.6], [27, 19, 1.2], [25, 15, 0.9]], c.main);
  g.group(); g.ellipse(14, 22, 7, 5.5, c.main);
  g.ellipse(14, 23, 4, 3, c.belly, { paint: true });
  g.group(); ears(x, 'pointy', 14, 13, 6.2);
  g.group(); g.ellipse(14, 13, 6.2, 5.6, c.main);
  for (let i = 0; i < 3; i++) { g.group(); g.ellipse(5 + i * 3, 4 + (i % 2) * 2, 0.8, 0.8, mkRamp('#fef9c3')); }
  if (back) return;
  face(x, 12, 4, { kind: 'fierce', mouth: 'w', mouthY: 15.2, cx: 14 });
}

// ---------------------------------------------------------------- formas livres
export function blob(x: Ctx) {
  const { g, c, back, st, p } = x;
  const kind = p.kind as string;
  const z = lerp(0.93, 1.05, st);
  const R = (v: number) => v * z;
  if (kind === 'slime') {
    const cy = 30 - R(7);
    if (p.beetle) sym((s) => { g.group(); g.ellipse(sx(s, R(9)), cy - R(6), R(5), R(2.6), mkRamp('#d9f99d'), { rot: -s * 0.5, shade: 'flat', tone: 0 }); });
    g.group();
    g.ellipse(16, cy, R(9.5), R(7.5), c.main, { gloss: true });
    g.poly([[16 - R(9.5), cy], [16 + R(9.5), cy], [16 + R(10.5), 29.5], [16 - R(10.5), 29.5]], c.main, { group: g.curGroup, shade: 'flat', tone: 3 });
    g.ellipse(16, cy - R(1), R(7), R(5), c.main, { paint: true, light: 0.1 });
    // pingos e brilho
    g.group(); g.ellipse(16 - R(7), 28.5, R(2), R(1.2), c.main);
    g.ellipse(16 - R(4), cy - R(4.5), R(1.6), R(1), WHITE, { paint: true, tone: 0 });
    g.group(); g.ellipse(16, cy - R(8), R(1.6), R(2), c.main, { rot: 0.3 });
    if (st >= 0.5) { g.group(); g.ellipse(16 + R(5), cy - R(7), R(2), R(2), c.acc); }
    if (back) return;
    face(x, cy - R(2), R(6), { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'open', mouthY: cy + R(2.2) });
    return;
  }
  if (kind === 'bubble') {
    const cy = 30 - R(10);
    g.group(); g.ellipse(16, cy, R(9.5), R(9.5), c.main, { gloss: true });
    g.ellipse(16, cy, R(7.8), R(7.8), mkRamp('#e0f7ff'), { paint: true, tone: 1 });
    g.ellipse(16 - R(3.5), cy - R(4), R(2.4), R(1.6), WHITE, { paint: true, tone: 0, rot: -0.6 });
    for (let i = 0; i < (st >= 0.5 ? 3 : 2); i++) { g.group(); g.ellipse(16 + R(9 + i * 1.5), cy - R(8 - i * 5), R(1.6 - i * 0.3), R(1.6 - i * 0.3), c.main, { gloss: true }); }
    if (st >= 1) { g.group(); g.poly([[16 - R(3), cy - R(9)], [16, cy - R(13)], [16 + R(3), cy - R(9)]], c.acc); }
    if (back) return;
    face(x, cy - R(1), R(6), { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: cy + R(3.2) });
    return;
  }
  if (kind === 'cloud') {
    const cy = 30 - R(11);
    g.group();
    for (const [dx, dy, r] of [[-6, 2, 4.6], [6, 2, 4.6], [-3, -2, 5.4], [3.5, -3, 5.8], [0, 2.5, 6]]) g.ellipse(16 + R(dx), cy + R(dy), R(r), R(r * 0.9), c.main, { group: g.curGroup, light: 0.15 });
    g.ellipse(16, cy + R(5), R(9), R(2.6), c.sec, { paint: true, tone: 2 });
    if (st >= 0.5) for (let i = -1; i <= 1; i++) { g.group(); g.capsule(16 + R(i * 4), cy + R(8.5), 0.5, 16 + R(i * 4 - 1), cy + R(11.5), 0.4, mkRamp('#7dd3fc')); }
    if (st >= 1) { g.group(); g.poly([[18, cy + R(7)], [21, cy + R(7)], [19, cy + R(10)], [21.5, cy + R(10)], [17, cy + R(15)], [18.4, cy + R(11)], [16.6, cy + R(11)]], mkRamp('#facc15')); }
    if (back) return;
    face(x, cy, R(6), { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: cy + R(3.4) });
    return;
  }
  if (kind === 'flame') {
    const cy = 30 - R(8);
    if (p.rock) { g.group(); g.poly([[16 - R(10), 29.5], [16 - R(9), cy - R(1)], [16 - R(4), cy - R(5)], [16 + R(5), cy - R(4)], [16 + R(10), cy], [16 + R(10.5), 29.5]], mkRamp('#78716c')); for (let i = 0; i < 3; i++) g.line(16 - R(6) + i * R(5), cy, 16 - R(5) + i * R(5), 29, mkRamp('#78716c'), 4); }
    const big = R(p.rock ? 8 : 9);
    flame(x, 16, cy - (p.rock ? R(5) : 0), big, c.main);
    if (st >= 0.5) { flame(x, 16 - big * 0.9, cy + R(2) - (p.rock ? R(4) : 0), big * 0.4, c.main); flame(x, 16 + big * 0.9, cy + R(2) - (p.rock ? R(4) : 0), big * 0.4, c.main); }
    if (!p.rock && !back) sym((s) => { g.group(); g.ellipse(sx(s, 3), 29, 1.8, 1, c.sec); });
    if (back) return;
    face(x, cy - (p.rock ? R(5) : 0) + big * 0.15, big * 0.55, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'open', mouthY: cy - (p.rock ? R(5) : 0) + big * 0.5 });
    return;
  }
  if (kind === 'wave') {
    const cy = 30 - R(9);
    // crista da onda enrolando por cima, com espuma
    g.group();
    g.chain([[16 + R(7), cy + R(2), R(3.6)], [16 + R(5), cy - R(5), R(3.4)], [16, cy - R(9), R(3)], [16 - R(5), cy - R(9.5), R(2.4)], [16 - R(8), cy - R(6.5), R(1.8)], [16 - R(7), cy - R(4), R(1.2)]], c.main, { light: 0.3 });
    for (let i = 0; i < 6; i++) g.ellipse(16 + R(5) - i * R(2.6), cy - R(7.5) - Math.sin(i / 5 * Math.PI) * R(3), R(1.5), R(1.1), WHITE, { paint: true, tone: 1 });
    g.group();
    g.ellipse(16, cy + R(2.5), R(8.5), R(6.5), c.main);
    g.ellipse(16, cy + R(7), R(8.5), R(1.8), c.sec, { paint: true, tone: 2 });
    if (p.wings) sym((s) => wing(x, s, R(8), cy - R(1), R(9), true, mkRamp('#e0f2fe')));
    if (back) return;
    face(x, cy + R(1), R(5.8), { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: cy + R(4.5) });
    return;
  }
  if (kind === 'wind') {
    const cy = 30 - R(11);
    if (p.wings) sym((s) => wing(x, s, R(5), cy - R(2), R(8 + st * 4), true, c.sec, c.acc));
    g.group();
    // funil de vento em anéis
    const rings: [number, number][] = [[-6, 9], [-2, 8], [2, 6.5], [6, 4.8], [9.5, 3]];
    for (const [dy, r] of rings) g.ellipse(16 + dy * 0.2, cy + R(dy), R(r), R(2.4), c.main, { group: g.curGroup });
    for (const [dy, r] of rings) g.line(16 - R(r) + 1, cy + R(dy) + R(1.5), 16 + R(r) - 1, cy + R(dy) + R(1.5), c.main, 3);
    if (p.dragon) { sym((s) => { g.group(); g.chain([[sx(s, 4), cy - R(8), 1], [sx(s, 6), cy - R(12), 0.6]], c.acc); }); }
    g.group(); g.ellipse(16 + R(7), cy - R(4), R(1.2), R(1.2), c.acc); g.group(); g.ellipse(16 - R(9), cy + R(2), R(1), R(1), c.acc);
    if (back) return;
    face(x, cy - R(5.5), R(6), { kind: st >= 1 ? 'fierce' : 'cute', mouth: p.dragon ? 'fang' : 'smile', mouthY: cy - R(2) });
    return;
  }
  if (kind === 'frost') {
    const cy = 30 - R(9.5);
    // coroa de gelo
    g.group();
    for (let i = -2; i <= 2; i++) g.poly([[16 + R(i * 2.6 - 1.4), cy - R(6)], [16 + R(i * 2.8), cy - R(10.5 + (2 - Math.abs(i)) * 1.6 + st * 2)], [16 + R(i * 2.6 + 1.4), cy - R(6)]], c.sec, { group: g.curGroup, tone: 1 });
    g.group(); g.ellipse(16, cy, R(9), R(8.6), c.main, { gloss: true });
    for (const [u, v] of [[-0.5, -0.3], [0.45, -0.5], [0.6, 0.3], [-0.3, 0.55]]) g.ellipse(16 + u * R(9), cy + v * R(8.6), R(0.9), R(0.9), WHITE, { paint: true, tone: 0 });
    sym((s) => { g.group(); g.ellipse(sx(s, R(4)), 29, R(2.4), R(1.2), c.sec); });
    if (back) return;
    face(x, cy - R(0.5), R(6), { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: cy + R(3.4) });
    return;
  }
  if (kind === 'drop') {
    const cy = 30 - R(8);
    if (p.dragon) { sym((s) => { g.group(); g.poly([[sx(s, R(6)), cy - R(4)], [sx(s, R(13)), cy - R(12)], [sx(s, R(12)), cy - R(3)], [sx(s, R(9)), cy + R(1)]], c.sec); }); g.group(); g.chain([[16 + R(6), 28, R(2)], [16 + R(11), 27, R(1.4)], [16 + R(13), 23, R(0.8)]], c.main); }
    g.group();
    g.ellipse(16, cy, R(8), R(7.6), c.main, { gloss: true });
    g.poly([[16 - R(5.5), cy - R(5)], [16, cy - R(16)], [16 + R(5.5), cy - R(5)]], c.main, { group: g.curGroup, shade: 'flat', tone: 2 });
    g.line(16 - R(0.5), cy - R(14), 16 - R(4), cy - R(5), c.main, 1);
    g.ellipse(16 - R(3.5), cy - R(3), R(1.6), R(2.2), WHITE, { paint: true, tone: 0 });
    if (p.dragon) sym((s) => { g.group(); g.chain([[sx(s, R(2.5)), cy - R(9), 1], [sx(s, R(5)), cy - R(13), 0.6]], c.acc); });
    if (back) return;
    face(x, cy, R(5.6), { kind: st >= 1 ? 'fierce' : 'cute', mouth: st >= 1 ? 'fang' : 'smile', mouthY: cy + R(3.4) });
    return;
  }
}

// ---------------------------------------------------------------- estrelas e flocos
export function star(x: Ctx) {
  const { g, c, back, st, p } = x;
  const kind = p.kind as string;
  const z = lerp(0.93, 1.05, st);
  if (kind === 'cross') return constellation(x);
  const cy = 30 - 11 * z;
  if (kind === 'star') {
    if (p.wings) sym((s) => wing(x, s, 5 * z, cy - 1, 10 * z, true, mkRamp('#f8fafc'), c.acc));
    if (p.sea) { g.group(); for (let i = 0; i < 6; i++) { const a = Math.PI * 2 * i / 6; g.ellipse(16 + Math.cos(a) * 13 * z, cy + Math.sin(a) * 12 * z, 1.4, 1.4, c.acc, { group: g.curGroup }); } }
    g.group();
    const pts: [number, number][] = [];
    const R = 12.5 * z, r = 6 * z;
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r : R; pts.push([16 + Math.cos(a) * rr, cy + 1 + Math.sin(a) * rr]); }
    g.poly(pts, c.main);
    g.ellipse(16, cy + 1, r * 1.05, r, c.main, { paint: true, tone: 1 });
    if (p.sea) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; for (let j = 1; j < 3; j++) g.ellipse(16 + Math.cos(a) * j * 3.6 * z, cy + 1 + Math.sin(a) * j * 3.6 * z, 0.6, 0.6, c.acc, { paint: true, tone: 1 }); }
    if (back) { g.ellipse(16, cy + 1, 2, 2, c.sec, { paint: true }); return; }
    face(x, cy, 4.6 * z, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: cy + 3.6 * z });
    return;
  }
  // floco de neve: seis braços com ramos
  const R = 12 * z;
  if (p.fairy) sym((s) => { g.group(); g.ellipse(sx(s, 7 * z), cy - 5 * z, 5 * z, 2.8 * z, mkRamp('#fbcfe8'), { rot: -s * 0.6, shade: 'flat', tone: 1 }); });
  g.group();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 2 + i * Math.PI / 3;
    const ex = 16 + Math.cos(a) * R, ey = cy + Math.sin(a) * R;
    g.capsule(16, cy, 1.4 * z, ex, ey, 0.8 * z, c.sec, { group: g.curGroup });
    for (const f of [0.55, 0.8]) {
      const mx = 16 + Math.cos(a) * R * f, my = cy + Math.sin(a) * R * f;
      for (const d of [-0.7, 0.7]) g.capsule(mx, my, 0.6 * z, mx + Math.cos(a + d) * 3 * z, my + Math.sin(a + d) * 3 * z, 0.4 * z, c.sec, { group: g.curGroup });
    }
    g.ellipse(ex, ey, 1.1 * z, 1.1 * z, c.acc, { group: g.curGroup, tone: 0 });
  }
  g.group(); g.poly(Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return [16 + Math.cos(a) * 6.2 * z, cy + Math.sin(a) * 6.2 * z] as [number, number]; }), c.main);
  if (back) return;
  face(x, cy - 1, 4.2 * z, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: cy + 2.6 * z });
}

function constellation(x: Ctx) {
  const { g, c, back } = x;
  // cinco estrelas ligadas por linhas de luz, a do meio tem rosto
  const pts: [number, number, number][] = [[16, 4, 3.6], [16, 27, 3.6], [6, 15, 3], [26, 13, 3.4], [21, 21, 2.2]];
  for (const [a, b] of [[0, 1], [2, 3]]) { g.group(); g.capsule(pts[a][0], pts[a][1], 0.6, pts[b][0], pts[b][1], 0.6, mkRamp('#93c5fd'), { lines: false }); }
  for (const [px, py, r] of pts) { g.group(); const P: [number, number][] = []; for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4; const rr = i % 2 ? r * 0.42 : r; P.push([px + Math.cos(a) * rr, py + Math.sin(a) * rr]); } g.poly(P, c.main); }
  g.group(); g.ellipse(16, 15, 6.6, 6.4, c.main, { gloss: true });
  g.ellipse(16, 15, 4.6, 4.4, mkRamp('#bfdbfe'), { paint: true, tone: 1 });
  if (back) return;
  face(x, 14, 4.6, { kind: 'cute', mouth: 'smile', mouthY: 17.6 });
}

// ---------------------------------------------------------------- olho flutuante
export function eyeball(x: Ctx) {
  const { g, c, back, st } = x;
  const cy = lerp(16, 15, st), r = lerp(8, 10, st);
  // tentáculos/cílios
  for (let i = 0; i < (st >= 0.5 ? 5 : 3); i++) { g.group(); const dx = (i - (st >= 0.5 ? 2 : 1)) * 3.2; g.chain([[16 + dx, cy + r - 1, 1.4], [16 + dx * 1.3, cy + r + 3, 1], [16 + dx * 1.1 + (i % 2 ? 1 : -1), cy + r + 6, 0.6]], c.sec); }
  // olhos extras (forma final)
  if (st >= 1) for (const [dx, dy] of [[-10, -6], [10, -6], [-9, 6], [9, 6]]) { g.group(); g.ellipse(16 + dx, cy + dy, 2.6, 2.6, c.main); if (!back) { g.ellipse(16 + dx, cy + dy, 1.8, 1.8, WHITE, { paint: true, tone: 1 }); g.ellipse(16 + dx + 0.3, cy + dy + 0.3, 1, 1, mkRamp(x.iris), { paint: true, tone: 3 }); } }
  // pálpebras pontudas
  sym((s) => { g.group(); g.tri(sx(s, r * 0.3), cy - r * 0.8, sx(s, r * 0.9), cy - r * 1.35, sx(s, r * 0.85), cy - r * 0.35, c.sec); });
  g.group(); g.ellipse(16, cy, r, r * 0.95, c.main);
  if (back) { g.ellipse(16, cy, r * 0.5, r * 0.5, c.sec, { paint: true, tone: 3 }); return; }
  // olho gigante
  g.ellipse(16, cy, r * 0.72, r * 0.68, WHITE, { paint: true, tone: 1 });
  g.ellipse(16 - r * 0.2, cy - r * 0.15, r * 0.4, r * 0.3, WHITE, { paint: true, tone: 0 });
  g.ellipse(16, cy + 0.4, r * 0.44, r * 0.46, mkRamp(x.iris), { paint: true, tone: 2 });
  g.ellipse(16, cy + 0.8, r * 0.28, r * 0.3, mkRamp(x.iris), { paint: true, tone: 4 });
  g.ellipse(16, cy + 0.6, r * 0.14, r * 0.2, mkRamp('#1c1428'), { paint: true, tone: 2 });
  const hx = g.gx(16 - r * 0.25), hy = g.gy(cy - r * 0.22);
  g.solid(hx, hy, '#ffffff'); g.solid(hx + 1, hy, '#ffffff'); g.solid(hx, hy + 1, '#ffffff');
  g.ellipse(16, cy - r * 0.78, r * 0.75, r * 0.2, c.main, { paint: true, tone: 3 });
}

// ---------------------------------------------------------------- guardião cósmico
export function cosmic(x: Ctx) {
  const { g, c, back } = x;
  // halo de estrelas
  g.group(); for (let i = 0; i < 8; i++) { const a = Math.PI * 2 * i / 8; g.ellipse(16 + Math.cos(a) * 13, 12 + Math.sin(a) * 11, 1.2, 1.2, mkRamp('#fde68a'), { group: g.curGroup }); }
  // cauda espectral
  g.group(); g.chain([[16, 22, 4.6], [19, 26, 3.2], [24, 28, 2], [27, 25, 1]], c.main);
  // braços longos
  sym((s) => { g.group(); g.chain([[sx(s, 4), 15, 1.6], [sx(s, 8.5), 18, 1.3], [sx(s, 10), 22, 1.2]], c.main); g.group(); g.ellipse(sx(s, 10.4), 23.2, 1.8, 1.8, c.acc, { gloss: true }); });
  g.group(); g.ellipse(16, 17, 5.2, 6.4, c.main);
  if (!back) { g.ellipse(16, 18, 3.2, 4.4, c.sec, { paint: true }); for (const [dx, dy] of [[-1, 16], [1.4, 19], [0, 21]]) g.ellipse(16 + dx, dy, 0.6, 0.6, mkRamp('#fef9c3'), { paint: true, tone: 0 }); }
  // cabeça com chifres de cristal
  sym((s) => { g.group(); g.poly([[sx(s, 2), 6], [sx(s, 6.5), -1], [sx(s, 4.5), 7]], c.acc); });
  g.group(); g.ellipse(16, 8, 5.4, 5, c.main);
  if (back) return;
  g.solid(g.gx(16), g.gy(4.6), '#fde68a'); g.solid(g.gx(16) - 1, g.gy(4.6), '#fde68a');
  face(x, 7.4, 4.4, { kind: 'fierce', mouth: 'line', mouthY: 10.6 });
}

// ---------------------------------------------------------------- fadas
export function fairy(x: Ctx) {
  const { g, c, back, st, p } = x;
  const by = lerp(22, 21, st);
  const hy = lerp(13, 11, st), hr = lerp(7.2, 6.8, st);
  const wings = p.wings as string;
  // asas
  if (wings !== 'stub' || st > 0) sym((s) => {
    g.group();
    if (wings === 'metal') { g.poly([[sx(s, 2), by - 4], [sx(s, 10 + st * 3), by - 13 - st * 3], [sx(s, 11 + st * 3), by - 6], [sx(s, 4), by - 2]], c.main, { tone: 1 }); g.line(sx(s, 3), by - 3, sx(s, 10 + st * 3), by - 12 - st * 3, c.main, 0); }
    else if (wings === 'ribbon') { g.chain([[sx(s, 2), by - 3, 0.9], [sx(s, 7), by - 9, 0.9], [sx(s, 11), by - 6, 0.8], [sx(s, 10), by - 1, 0.7], [sx(s, 13), by + 3, 0.6]], s < 0 ? c.acc : c.sec); }
    else { g.ellipse(sx(s, 7 + st * 2), by - 8 - st * 2, 5 + st * 2, 4 + st * 1.5, mkRamp('#fbcfe8'), { rot: -s * 0.5, tone: 1, shade: 'flat' }); g.group(); g.ellipse(sx(s, 6 + st), by - 1.5, 3.4 + st, 2.4 + st * 0.6, mkRamp('#fbcfe8'), { rot: -s * 0.3, tone: 2, shade: 'flat' }); g.ellipse(sx(s, 7 + st * 2), by - 8 - st * 2, 1.4, 1.2, c.acc, { paint: true, tone: 1 }); }
  });
  else sym((s) => { g.group(); g.ellipse(sx(s, 4.5), by - 4, 2.4, 1.4, c.sec, { rot: -s * 0.5 }); });
  // vestidinho em sino e pezinhos
  sym((s) => { g.group(); g.ellipse(sx(s, 1.6), 29, 1.4, 1, c.sec); });
  g.group();
  g.poly([[16 - 2.2, by - 4], [16 + 2.2, by - 4], [16 + 5 + st, by + 5.5], [16 - 5 - st, by + 5.5]], c.sec);
  g.ellipse(16, by + 5.5, 5 + st, 1.4, c.sec, { group: g.curGroup, tone: 3 });
  for (let i = -1; i <= 1; i++) g.line(16 + i * 2, by - 3, 16 + i * 4, by + 5, c.sec, 3);
  if (wings === 'ribbon') for (let i = 0; i < 3; i++) g.line(16 - 5 + i * 0.5, by + 2 - i * 2.5, 16 + 5 - i * 0.5, by + 2 - i * 2.5, i % 2 ? c.acc : c.main, 1);
  // bracinhos
  sym((s) => { g.group(); g.capsule(sx(s, 2), by - 3, 0.9, sx(s, 4.4), by + 0.5, 0.8, mkRamp('#fbe3cf')); });
  // cabeça e cabelo
  const hair = c.acc;
  if (p.hair === 'long') { g.group(); g.ellipse(16, hy + 3, hr * 1.15, hr * 1.2, hair); }
  if (p.hair === 'buns') sym((s) => { g.group(); g.ellipse(sx(s, hr * 0.85), hy - hr * 0.65, 2.2, 2.2, hair); });
  const skin = mkRamp('#fbe3cf');
  g.group(); g.ellipse(16, hy, hr, hr * 0.95, skin);
  g.ellipse(16, hy - hr * 0.62, hr * 1.02, hr * 0.42, hair, { paint: true });
  if (!back) g.poly([[16 - hr, hy - hr * 0.3], [16 - 1, hy - hr * 0.2], [16 - 2.6, hy - hr * 0.55]], hair, { paint: true, tone: 2 });
  else g.ellipse(16, hy, hr * 1.05, hr, hair, { paint: true });
  // antenas de fada
  sym((s) => { g.group(); g.capsule(sx(s, 1.6), hy - hr * 0.85, 0.35, sx(s, 3.2), hy - hr * 1.5, 0.35, c.dark, { lines: false }); g.ellipse(sx(s, 3.4), hy - hr * 1.6, 0.9, 0.9, c.acc, { group: g.curGroup }); });
  if (p.crown || st >= 1) { g.group(); g.poly([[13, hy - hr * 0.85], [13.4, hy - hr * 1.45], [14.8, hy - hr * 1.05], [16, hy - hr * 1.6], [17.2, hy - hr * 1.05], [18.6, hy - hr * 1.45], [19, hy - hr * 0.85]], mkRamp('#facc15')); }
  if (p.halo) { g.group(); g.ellipse(16, hy - hr * 1.9, 4, 1.2, mkRamp('#fef08a'), { lines: false }); g.ellipse(16, hy - hr * 1.9, 2.6, 0.5, mkRamp('#fef08a'), { paint: true, tone: 4 }); }
  if (back) return;
  face(x, hy - hr * 0.05, hr * 0.55, { kind: st >= 1 ? 'round' : 'cute', mouth: 'smile', mouthY: hy + hr * 0.5 });
  void (c as unknown as Ramp);
}
