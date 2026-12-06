// Aves (passarinho, gaivota, arara, tucano, coruja, pavão, tuiuiú),
// aves lendárias e morcegos.
import { Ramp, mkRamp } from './core';
import { Ctx, sym, sx, face } from './kit';
import { flame } from './mammals';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Asa de penas: elipse com pontas de pena embaixo. spread = aberta para cima. */
export function wing(x: Ctx, s: number, ax: number, ay: number, len: number, spread: boolean, r: Ramp, tip?: Ramp) {
  const { g } = x;
  g.group();
  if (spread) {
    // asa aberta: leque de penas subindo para fora
    const ox = sx(s, ax), oy = ay;
    const pts: [number, number][] = [[ox, oy + 1]];
    const n = 5;
    for (let i = 0; i <= n; i++) {
      const L = len * (1 - i * 0.09);
      const ex = ox + s * Math.sin(0.25 + i * 0.24) * L, ey = oy - Math.cos(0.25 + i * 0.24) * L;
      pts.push([ex, ey]);
      const mx = ox + s * Math.sin(0.36 + i * 0.24) * L * 0.78, my = oy - Math.cos(0.36 + i * 0.24) * L * 0.78;
      if (i < n) pts.push([mx, my]);
    }
    pts.push([ox + s * len * 0.35, oy + len * 0.35]);
    g.poly(pts, r);
    if (tip) for (let i = 0; i <= n; i++) {
      const L = len * (1 - i * 0.09);
      const ex = ox + s * Math.sin(0.25 + i * 0.24) * L, ey = oy - Math.cos(0.25 + i * 0.24) * L;
      g.ellipse(ex - s * Math.sin(0.25 + i * 0.24) * 1.2, ey + Math.cos(0.25 + i * 0.24) * 1.2, 1.3, 1.3, tip, { paint: true });
    }
    // braço da asa (borda clara)
    g.line(ox, oy, ox + s * len * 0.42, oy - len * 0.82, r, 1);
  } else {
    // asa fechada ao lado do corpo
    g.ellipse(sx(s, ax), ay, len * 0.36, len * 0.6, r, { rot: s * 0.35 });
    for (let i = 0; i < 3; i++) g.ellipse(sx(s, ax + 0.6 + i * 0.4), ay + len * 0.35 + i * 0.55, len * 0.18, len * 0.16, tip ?? r, { paint: true, tone: 3 });
    g.line(sx(s, ax - len * 0.12), ay - len * 0.3, sx(s, ax + len * 0.15), ay + len * 0.32, r, 3);
  }
}

// p.beak: short|long|hook|toucan ; p.crest: tuft|fan ; p.tail: short|fork|long|peacock ; p.owl ; p.heron ; p.round ; p.spread
export function bird(x: Ctx) {
  const { g, c, back, st, p } = x;
  const spread = !!p.spread && st >= 1;
  const heron = !!p.heron;
  const bodyY = heron ? 16 : lerp(21, 20, st);
  const brx = heron ? lerp(5.6, 6.6, st) : p.round ? lerp(7.5, 8.5, st) : lerp(6.6, 7.6, st);
  const bry = heron ? lerp(5, 5.8, st) : p.round ? lerp(7, 8, st) : lerp(6.6, 7.4, st);
  const hr = heron ? 4.4 : p.owl ? lerp(7.2, 7.6, st) : lerp(5.6, 5.4, st);
  const hy = heron ? 5.6 : p.round ? bodyY - bry + 1 : bodyY - bry - hr * 0.35;

  // rabo atrás
  const tailR = c.sec;
  g.group();
  if (p.tail === 'peacock') {
    const n = Math.round(lerp(5, 9, st)), R = lerp(12, 15, st);
    for (let i = 0; i < n; i++) { const a = Math.PI * (1.0 + i / (n - 1)); g.capsule(16, bodyY, 1, 16 + Math.cos(a) * R * 0.8, bodyY - 1 + Math.sin(a) * R * 0.8, 1.6, tailR, { group: g.curGroup }); g.ellipse(16 + Math.cos(a) * R * 0.85, bodyY - 1 + Math.sin(a) * R * 0.85, 2.4, 2.6, tailR, { group: g.curGroup }); }
    for (let i = 0; i < n; i++) { const a = Math.PI * (1.0 + i / (n - 1)); g.ellipse(16 + Math.cos(a) * R * 0.86, bodyY - 1 + Math.sin(a) * R * 0.86, 1.2, 1.3, c.acc, { paint: true, tone: 1 }); g.ellipse(16 + Math.cos(a) * R * 0.86, bodyY - 1 + Math.sin(a) * R * 0.86, 0.5, 0.6, c.main, { paint: true, tone: 3 }); }
  } else if (p.tail === 'long') {
    sym((s) => g.capsule(sx(s, 1.2), bodyY + bry - 2, 1.6, sx(s, 3.4), bodyY + bry + 7 * lerp(0.6, 1, st), 0.8, s < 0 ? c.sec : c.acc, { group: g.curGroup }));
  } else if (p.tail === 'fork') {
    sym((s) => g.tri(16, bodyY + bry - 3, sx(s, 5), bodyY + bry + 3, sx(s, 1), bodyY + bry + 1, tailR, { group: g.curGroup }));
  } else {
    g.tri(13, bodyY + bry - 3, 16, bodyY + bry + 3, 19, bodyY + bry - 3, tailR);
  }
  // pernas
  if (heron) {
    sym((s) => { g.group(); g.capsule(sx(s, 2), bodyY + 3, 0.8, sx(s, 2.2), 23, 0.7, mkRamp('#4a4a58')); g.capsule(sx(s, 2.2), 23, 0.75, sx(s, 2.4), 28.6, 0.6, mkRamp('#4a4a58'), { group: g.curGroup }); g.group(); g.ellipse(sx(s, 2.9), 29.1, 2, 0.8, mkRamp('#4a4a58')); });
  } else {
    sym((s) => { g.group(); g.capsule(sx(s, 2.5), bodyY + bry - 1, 0.8, sx(s, 2.7), 28.8, 0.7, mkRamp('#f59e0b')); for (const d of [-1, 0, 1]) g.capsule(sx(s, 2.7), 28.8, 0.5, sx(s, 2.7 + d * 1.1), 29.6, 0.45, mkRamp('#f59e0b'), { group: g.curGroup }); });
  }
  // asas abertas ficam atrás do corpo; fechadas na frente
  if (spread) sym((s) => wing(x, s, brx * 0.55, bodyY - bry * 0.4, lerp(10, 15, st), true, c.sec, c.acc));
  // corpo
  g.group();
  g.ellipse(16, bodyY, brx, bry, c.main);
  if (!back) g.ellipse(16, bodyY + bry * 0.25, brx * 0.62, bry * 0.66, p.owl ? c.belly : c.belly, { paint: true });
  if (!back && p.owl) for (let i = 0; i < 4; i++) g.line(14 + (i % 2) * 2.5, bodyY + i * 1.6 - 1, 15 + (i % 2) * 2.5, bodyY + i * 1.6 - 1, c.sec, 3);
  if (back) g.ellipse(16, bodyY - 1, brx * 0.5, bry * 0.7, c.sec, { paint: true, tone: 3 });
  if (!spread) sym((s) => wing(x, s, brx - 0.6, bodyY + 0.4, lerp(8, 10, st), false, heron ? c.main : c.sec, c.dark));
  // pescoço longo do tuiuiú
  if (heron) { g.group(); g.capsule(16, bodyY - 4, 2.4, 16, hy + 2, 1.7, mkRamp('#1f2937')); g.ellipse(16, bodyY - bry + 1.6, 3, 1.4, mkRamp('#dc2626'), { paint: true }); }
  // cabeça
  g.group();
  if (p.crest === 'tuft' || (p.owl && !back)) {
    if (p.owl) sym((s) => g.tri(sx(s, hr * 0.35), hy - hr * 0.6, sx(s, hr * 0.95), hy - hr * 1.35, sx(s, hr * 0.95), hy - hr * 0.3, c.main, { group: g.curGroup }));
    else { g.tri(15, hy - hr * 0.7, 15.5, hy - hr * 1.7 - st * 1.5, 17.5, hy - hr * 0.8, c.acc); g.tri(16, hy - hr * 0.8, 18.5, hy - hr * 1.5 - st, 18.5, hy - hr * 0.5, c.acc, { group: g.curGroup }); }
  }
  if (p.crest === 'fan') { for (let i = -1; i <= 1; i++) { g.capsule(16, hy - hr * 0.8, 0.3, 16 + i * 1.8, hy - hr * 1.6, 0.3, c.dark, { group: g.curGroup, lines: false }); g.ellipse(16 + i * 1.9, hy - hr * 1.75, 0.9, 0.9, c.acc, { group: g.curGroup }); } }
  if (p.owl && back) sym((s) => g.tri(sx(s, hr * 0.35), hy - hr * 0.6, sx(s, hr * 0.95), hy - hr * 1.35, sx(s, hr * 0.95), hy - hr * 0.3, c.main, { group: g.curGroup }));
  g.group();
  const headR = heron ? mkRamp('#1f2937') : c.main;
  g.ellipse(16, hy, hr, hr * 0.92, headR, { group: p.round ? g.curGroup : undefined });
  if (back) return;
  if (p.owl) { g.ellipse(16, hy + 0.4, hr * 0.92, hr * 0.7, c.belly, { paint: true }); g.line(16, hy - hr * 0.55, 16, hy + 0.5, c.main, 2); }
  if (p.beak === 'toucan') sym((s) => g.ellipse(sx(s, hr * 0.42), hy, hr * 0.4, hr * 0.45, mkRamp('#f8fafc'), { paint: true }));
  const eyeKind = p.owl ? 'round' : st >= 1 ? 'fierce' : 'cute';
  face(x, hy - hr * (p.owl ? 0.28 : 0.3), hr * (p.owl ? 0.5 : 0.62), { kind: eyeKind, mouth: 'none', blush: !heron });
  // bico
  const by = hy + hr * 0.25;
  const beakR = p.beak === 'toucan' ? mkRamp('#f97316') : p.beak === 'hook' ? mkRamp(p.owl ? '#fbbf24' : '#f1f5f9') : mkRamp('#f59e0b');
  g.group();
  if (p.beak === 'long') g.poly([[14.4, by - 0.6], [17.6, by - 0.6], [16.4, by + hr * (heron ? 1.6 : 0.9) + st * 1.5], [15.6, by + hr * (heron ? 1.6 : 0.9) + st * 1.5]], heron ? mkRamp('#3a3a48') : beakR);
  else if (p.beak === 'hook') { g.poly([[14.2, by - 0.8], [17.8, by - 0.8], [17.2, by + 1.6], [16, by + 3], [15, by + 2.2]], beakR); g.line(14.8, by + 1, 17, by + 1, beakR, 4); }
  else if (p.beak === 'toucan') { g.ellipse(16, by + 2.6, 2.6, 4.2 + st * 1.2, beakR); g.ellipse(16, by + 5 + st, 2, 1.8, mkRamp('#1f2937'), { paint: true }); g.ellipse(16, by + 0.8, 2.4, 1.2, mkRamp('#facc15'), { paint: true }); }
  else g.tri(14.6, by - 0.4, 17.4, by - 0.4, 16, by + 2.2, beakR);
}

// ---------------------------------------------------------------- ave lendária
export function legendBird(x: Ctx) {
  const { g, c, back, p } = x;
  const el = p.el as string;
  const bodyY = 18.5, hy = 8.5;
  // cauda longa em plumas
  for (let i = -2; i <= 2; i++) {
    g.group();
    g.chain([[16 + i * 0.8, bodyY + 4, 1.6], [16 + i * 2.6, bodyY + 9, 1.4], [16 + i * 4.2, 29, 1]], i % 2 ? c.sec : c.main);
    if (el === 'fire') flame(x, 16 + i * 4.2, 27.6, 1.6);
  }
  // asas abertas e grandes
  sym((s) => {
    wing(x, s, 3, bodyY - 3, 16, true, c.main, el === 'thunder' ? mkRamp('#1e293b') : c.acc);
    if (el === 'thunder') { g.group(); g.poly([[sx(s, 9), bodyY - 13], [sx(s, 12), bodyY - 13], [sx(s, 10.5), bodyY - 10], [sx(s, 13), bodyY - 10], [sx(s, 8.5), bodyY - 4], [sx(s, 9.8), bodyY - 8.5], [sx(s, 7.8), bodyY - 8.5]], mkRamp('#fef08a'), { lines: false }); }
    if (el === 'ice') for (let i = 0; i < 3; i++) { g.group(); g.poly([[sx(s, 8 + i * 2.5), bodyY - 6 - i * 2.6], [sx(s, 9 + i * 2.5), bodyY - 10 - i * 2.6], [sx(s, 10 + i * 2.5), bodyY - 6 - i * 2.6]], mkRamp('#f0f9ff'), { lines: false }); }
    if (el === 'fire') flame(x, sx(s, 12), bodyY - 13, 2.2);
  });
  // corpo e pescoço
  g.group();
  g.ellipse(16, bodyY, 5.4, 6.6, c.main);
  if (!back) g.ellipse(16, bodyY + 1.4, 3.4, 4.6, c.acc, { paint: true });
  g.capsule(16, bodyY - 4, 3.2, 16, hy + 1.5, 2.4, c.main, { group: g.curGroup });
  // pernas com garras
  sym((s) => { g.group(); g.capsule(sx(s, 2), bodyY + 5, 0.9, sx(s, 2.4), 27.5, 0.7, mkRamp('#a16207')); for (const d of [-1, 0, 1]) g.capsule(sx(s, 2.4), 27.6, 0.5, sx(s, 2.4 + d * 1.2), 28.6, 0.4, mkRamp('#a16207'), { group: g.curGroup }); });
  // cabeça com crista
  g.group();
  for (let i = -1; i <= 1; i++) g.tri(15 + i * 1.6, hy - 2, 16 + i * 3.6, hy - 8 + Math.abs(i) * 2, 17 + i * 1.6, hy - 2, el === 'thunder' ? mkRamp('#fef08a') : c.acc, { group: g.curGroup });
  if (el === 'fire') flame(x, 16, hy - 6, 2.6);
  g.group();
  g.ellipse(16, hy, 4.2, 3.8, c.main);
  if (back) return;
  face(x, hy - 1.2, 3.4, { kind: 'fierce', mouth: 'none', blush: false });
  g.group(); g.poly([[14.6, hy + 1], [17.4, hy + 1], [16.6, hy + 4.4], [16, hy + 5], [15.4, hy + 4]], mkRamp('#f59e0b'));
}

// ---------------------------------------------------------------- morcego
export function bat(x: Ctx) {
  const { g, c, back, st } = x;
  const by = lerp(17, 16, st), r = lerp(6.2, 6.8, st);
  const span = lerp(10, 14.5, st);
  // asas de membrana
  sym((s) => {
    g.group();
    const pts: [number, number][] = [[sx(s, r * 0.4), by - 2], [sx(s, span * 0.55), by - r - 3 - st * 2], [sx(s, span), by - r + 1 - st * 2], [sx(s, span + 0.6), by + 3], [sx(s, span * 0.8), by + 1.5], [sx(s, span * 0.66), by + 4.5], [sx(s, span * 0.45), by + 2.5], [sx(s, span * 0.3), by + 5], [sx(s, r * 0.4), by + 3]];
    g.poly(pts, c.sec);
    g.line(sx(s, r * 0.6), by - 1, sx(s, span * 0.55), by - r - 2.6 - st * 2, c.sec, 1);
    g.line(sx(s, span * 0.55), by - r - 2 - st * 2, sx(s, span * 0.8), by + 1, c.sec, 4);
    g.line(sx(s, span * 0.55), by - r - 2 - st * 2, sx(s, span * 0.45), by + 2.2, c.sec, 4);
    g.ellipse(sx(s, span * 0.6), by - 0.5, 2, 1.6, x.c.dark, { paint: true, tone: 2 });
  });
  // pezinhos
  sym((s) => { g.group(); g.ellipse(sx(s, 2), by + r + 0.6, 1.3, 1, c.dark); });
  // corpo-cabeça redondo
  sym((s) => { g.group(); g.tri(sx(s, r * 0.3), by - r * 0.6, sx(s, r * 0.9), by - r * 1.65 - st, sx(s, r * 1.0), by - r * 0.2, c.main); if (!back) g.tri(sx(s, r * 0.5), by - r * 0.65, sx(s, r * 0.85), by - r * 1.35 - st, sx(s, r * 0.88), by - r * 0.4, c.inner, { paint: true }); });
  g.group(); g.ellipse(16, by, r, r * 0.95, c.main);
  if (back) return;
  g.ellipse(16, by + r * 0.4, r * 0.6, r * 0.5, c.belly, { paint: true });
  face(x, by - r * 0.3, r * 0.55, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'fang', mouthY: by + r * 0.4 });
  if (st >= 1) g.ellipse(16, by - r * 0.85, 1, 1, c.acc, { paint: true, tone: 1 });
}
