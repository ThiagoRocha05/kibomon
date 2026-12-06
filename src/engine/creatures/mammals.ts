// Mamíferos: quadrúpede sentado (filhotes), quadrúpede em pé (formas finais)
// e bípede (lutadores, macacos, preguiça, lobisomem, curupira).
import { Ramp, mkRamp } from './core';
import { Ctx, sym, sx, face } from './kit';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------------------------------------------------------- orelhas
export function ears(x: Ctx, kind: string, hx: number, hy: number, hr: number) {
  const { g, c, back } = x;
  const inner = back ? c.main : c.inner;
  sym((s) => {
    g.group();
    if (kind === 'pointy' || kind === 'fox' || kind === 'tuft') {
      const tall = kind === 'fox' ? 1.35 : 1;
      const bx = sx(s, hr * 0.62), by = hy - hr * 0.55;
      const tip: [number, number] = [sx(s, hr * (kind === 'fox' ? 0.95 : 0.88)), hy - hr * 1.32 * tall];
      g.poly([[sx(s, hr * 0.18), by + 0.6], tip, [sx(s, hr * 1.02), hy - hr * 0.1]], c.main);
      g.poly([[sx(s, hr * 0.36), by + 0.6], [sx(s, hr * 0.84), hy - hr * 1.1 * tall], [sx(s, hr * 0.84), hy - hr * 0.35]], inner, { paint: true, tone: back ? 3 : 2 });
      if (kind === 'tuft') g.ellipse(tip[0] + s * 1.2, tip[1] + 2.6, 2, 2.6, c.belly, { rot: s * 0.4 });
      if (kind === 'fox') g.poly([[tip[0] - 1.2, tip[1] + 2.6], tip, [tip[0] + 1.2, tip[1] + 2.6]], c.dark, { paint: true });
      void bx;
    } else if (kind === 'round') {
      g.ellipse(sx(s, hr * 0.78), hy - hr * 0.78, hr * 0.38, hr * 0.38, c.main);
      if (!back) g.ellipse(sx(s, hr * 0.78), hy - hr * 0.74, hr * 0.2, hr * 0.2, inner, { paint: true });
    } else if (kind === 'mouse') {
      g.ellipse(sx(s, hr * 0.86), hy - hr * 0.72, hr * 0.5, hr * 0.5, c.main);
      if (!back) g.ellipse(sx(s, hr * 0.86), hy - hr * 0.7, hr * 0.3, hr * 0.3, inner, { paint: true });
    } else if (kind === 'long') {
      g.ellipse(sx(s, hr * 0.45), hy - hr * 1.45, hr * 0.3, hr * 0.85, c.main, { rot: s * 0.18 });
      if (!back) g.ellipse(sx(s, hr * 0.45), hy - hr * 1.38, hr * 0.15, hr * 0.62, inner, { paint: true, rot: s * 0.18 });
    } else if (kind === 'floppy') {
      g.ellipse(sx(s, hr * 0.82), hy - hr * 0.5, hr * 0.3, hr * 0.42, c.sec, { rot: -s * 0.9 });
    } else if (kind === 'fin') {
      g.poly([[sx(s, hr * 0.7), hy - hr * 0.2], [sx(s, hr * 1.5), hy - hr * 0.9], [sx(s, hr * 0.95), hy + hr * 0.3]], c.sec);
    }
  });
}

// ---------------------------------------------------------------- rabos
export function tail(x: Ctx, kind: string, bx: number, by: number, size: number) {
  const { g, c } = x;
  g.group();
  const z = size;
  if (kind === 'up') g.chain([[bx, by, 1.4 * z], [bx + 4 * z, by - 3 * z, 1.3 * z], [bx + 4.5 * z, by - 7 * z, 1.2 * z], [bx + 3 * z, by - 9 * z, 1.1 * z]], c.main);
  else if (kind === 'fox') { g.ellipse(bx + 3.5 * z, by - 4 * z, 3 * z, 5.2 * z, c.main, { rot: 0.5 }); g.ellipse(bx + 5.6 * z, by - 7.6 * z, 1.9 * z, 2.2 * z, c.belly, { paint: true }); }
  else if (kind === 'long') g.chain([[bx, by, 1 * z], [bx + 4 * z, by - 1 * z, 0.8 * z], [bx + 6.5 * z, by - 4 * z, 0.7 * z], [bx + 6 * z, by - 7 * z, 0.6 * z]], c.main);
  else if (kind === 'curly') { g.chain([[bx, by, 1.1 * z], [bx + 3 * z, by - 2 * z, 1 * z]], c.main); g.ellipse(bx + 3.6 * z, by - 3.8 * z, 1.8 * z, 1.8 * z, c.main); g.ellipse(bx + 3.6 * z, by - 3.8 * z, 0.8 * z, 0.8 * z, c.main, { paint: true, tone: 3 }); }
  else if (kind === 'stub') g.ellipse(bx + 1.5 * z, by - 1 * z, 1.6 * z, 1.4 * z, c.belly);
  else if (kind === 'flame') {
    g.chain([[bx, by, 1.2 * z], [bx + 3.5 * z, by - 2 * z, 1.1 * z], [bx + 4.5 * z, by - 5 * z, 1 * z]], c.main);
    flame(x, bx + 4.6 * z, by - 7.5 * z, 2.6 * z);
  } else if (kind === 'ring') {
    g.chain([[bx, by, 1.5 * z], [bx + 4 * z, by - 3 * z, 1.5 * z], [bx + 4.4 * z, by - 7.5 * z, 1.4 * z]], c.main);
    for (let i = 0; i < 3; i++) g.ellipse(bx + (1.5 + i * 1.3) * z, by - (1.2 + i * 2.8) * z, 1.6 * z, 0.7 * z, c.dark, { paint: true, rot: 0.6 });
  } else if (kind === 'key') {
    // chave de corda de brinquedo (rato de corda)
    const key = mkRamp('#f2c14e');
    g.capsule(bx, by - 2 * z, 0.9 * z, bx + 4 * z, by - 4.5 * z, 0.9 * z, key);
    g.ellipse(bx + 5.6 * z, by - 8 * z, 2.2 * z, 2.8 * z, key, { rot: 0.5, group: g.curGroup });
    g.ellipse(bx + 7.2 * z, by - 3.6 * z, 2.2 * z, 1.8 * z, key, { rot: 0.5, group: g.curGroup });
    g.ellipse(bx + 5.6 * z, by - 8 * z, 0.9 * z, 1.2 * z, key, { paint: true, tone: 4, rot: 0.5 });
    g.ellipse(bx + 7.2 * z, by - 3.6 * z, 0.9 * z, 0.7 * z, key, { paint: true, tone: 4, rot: 0.5 });
  } else if (kind === 'scaled') {
    g.chain([[bx, by, 2 * z], [bx + 4 * z, by - 1 * z, 1.6 * z], [bx + 7 * z, by - 3 * z, 1 * z]], c.sec);
    for (let i = 0; i < 3; i++) g.line(bx + i * 2.2 * z, by - (i * 0.8 + 1.6) * z, bx + i * 2.2 * z + 1, by + 1.4 * z - i * 0.6 * z, c.sec, 4);
  } else if (kind === 'bushy') {
    g.ellipse(bx + 3 * z, by - 4 * z, 2.8 * z, 5 * z, c.main, { rot: 0.35 });
  }
}

/** Chama em gota (cauda de fogo, topete, velas). */
export function flame(x: Ctx, cx: number, cy: number, r: number, hot?: Ramp) {
  const { g } = x;
  const outer = hot ?? mkRamp('#f97316');
  const mid = mkRamp('#facc15');
  g.group();
  g.poly([[cx - r, cy + r * 0.4], [cx - r * 0.55, cy - r * 0.8], [cx - r * 0.1, cy - r * 0.2], [cx + r * 0.1, cy - r * 1.9], [cx + r * 0.6, cy - r * 0.5], [cx + r * 0.9, cy - r * 1.1], [cx + r, cy + r * 0.4], [cx, cy + r * 1.1]], outer, { lines: false });
  g.ellipse(cx, cy + r * 0.25, r * 0.55, r * 0.75, mid, { paint: true, tone: 1 });
  g.ellipse(cx, cy + r * 0.45, r * 0.25, r * 0.38, mkRamp('#fff7c2'), { paint: true, tone: 0 });
}

function leafShape(x: Ctx, cx: number, cy: number, len: number, wid: number, rot: number, r: Ramp) {
  const { g } = x;
  g.ellipse(cx, cy, wid, len, r, { rot });
  // nervura central
  const dx = Math.sin(rot) * len * 0.8, dy = -Math.cos(rot) * len * 0.8;
  g.line(cx - dx * 0.8, cy - dy * 0.8, cx + dx * 0.8, cy + dy * 0.8, r, 3);
}
export { leafShape };

// ---------------------------------------------------------------- quadrúpede
// p.ears, p.tail, p.snout ('short'|'long'|'trunk'|'none'|'pig'), p.pattern ('spots'|'stripes'|'rosettes'|'mask'|'socks'),
// p.extra (lista): 'leaf','flame','shell','spikes','gem','mane','scales','claws','wool','tusks','crescent','crystal','flowerback'
export function quad(x: Ctx) {
  const { g, c, back, st, p } = x;
  const extra: string[] = p.extra ?? [];
  const has = (k: string) => extra.includes(k);
  const stand = !!p.stand;
  // forma final: sentado ereto, peito estufado e patas da frente compridas
  const tall = st >= 1 && !stand;
  // proporções: filhote = cabeção; final = corpo maior, cabeça proporcionalmente menor
  const hr = tall ? 7 : lerp(8.4, 6.8, st);
  const hy = stand ? 11.5 : tall ? 9.6 : lerp(12.2, 11, st);
  const bodyY = stand ? 20.5 : tall ? 21.2 : 23;
  const bodyRX = stand ? 9.6 : tall ? 7.4 : lerp(6.4, 7.6, st);
  const bodyRY = stand ? 6 : tall ? 7.4 : lerp(5.6, 6.4, st);

  // ---- atrás: rabo (de frente), espinhos, juba, crista de cristal
  if (!back && p.tail) tail(x, p.tail, stand ? 24 : 20.5, stand ? 21 : 26, lerp(0.85, 1.1, st));
  if (has('spikes')) {
    // capa de espinhos: estrela irregular atrás da cabeça e dos ombros
    g.group();
    const pts: [number, number][] = [];
    const n = 11;
    for (let i = 0; i <= n * 2; i++) {
      const a = Math.PI * (0.78 + i / (n * 2) * 1.44);
      const rr = i % 2 ? hr * 1.02 : hr * (1.62 + (i % 4 === 0 ? 0.12 : 0));
      pts.push([16 + Math.cos(a) * rr * 1.08, hy + 2 + Math.sin(a) * rr]);
    }
    g.poly(pts, c.sec);
    for (let i = 0; i < n; i++) { const a = Math.PI * (0.85 + i / (n - 1) * 1.3); g.line(16 + Math.cos(a) * hr * 0.9, hy + 2 + Math.sin(a) * hr * 0.9, 16 + Math.cos(a) * hr * 1.45, hy + 2 + Math.sin(a) * hr * 1.4, c.sec, i % 2 ? 1 : 3); }
    if (has('flowerback') || p.flowerSpikes) flowerTop(x, 16 + hr * 0.9, hy - hr * 0.9, 2.2, c.acc);
  }
  // asas (gato de fogo alado, ouriço-pássaro)
  if (p.wings === 'flame' || p.wingsBird) sym((s) => {
    g.group();
    const wr = p.wings === 'flame' ? mkRamp('#e23a2a') : c.sec;
    const ox = sx(s, 5), oy = bodyY - 4;
    g.poly([[ox, oy + 2], [ox + s * 6, oy - 9], [ox + s * 12, oy - 11], [ox + s * 11, oy - 6], [ox + s * 13, oy - 4], [ox + s * 10, oy - 1], [ox + s * 11, oy + 2], [ox + s * 6, oy + 3]], wr);
    g.line(ox, oy + 1, ox + s * 11, oy - 10, wr, 1);
    if (p.wings === 'flame') { g.ellipse(ox + s * 8, oy - 4, 2.4, 2, mkRamp('#facc15'), { paint: true, tone: 1 }); }
    else for (let i = 0; i < 3; i++) g.line(ox + s * (4 + i * 2.5), oy - 3 - i * 2, ox + s * (5 + i * 3), oy + 1, wr, 4);
  });
  if (has('gflame')) { for (const [dx, dy, r] of [[-7, -4, 2.6], [7, -4, 2.6], [-4, -7, 3], [4, -7, 3]]) flame(x, 16 + dx, bodyY + dy, r, mkRamp('#22c55e')); }
  if (has('mane')) { g.group(); g.ellipse(16, hy + 1.5, hr * 1.32, hr * 1.18, c.sec); for (let i = 0; i < 8; i++) { const a = Math.PI * 2 * i / 8 + 0.2; g.ellipse(16 + Math.cos(a) * hr * 1.2, hy + 1.5 + Math.sin(a) * hr * 1.05, 2, 2, c.sec, { group: g.curGroup }); } }
  if (has('crystal')) { g.group(); sym((s) => { g.poly([[sx(s, 3), bodyY - 3], [sx(s, 6), bodyY - 11], [sx(s, 8), bodyY - 3]], c.acc, { group: g.curGroup }); }); g.poly([[13.5, bodyY - 4], [16, bodyY - 13], [18.5, bodyY - 4]], c.acc, { group: g.curGroup }); }
  if (has('flowerback') && !back) { flowerTop(x, 16, hy - hr * 1.0, 3.6, c.acc); }

  // ---- patas de trás / corpo
  if (stand) {
    sym((s) => { g.group(); g.capsule(sx(s, 7.5), bodyY + 1, 2.6, sx(s, 8), 28.6, 2, c.main); g.ellipse(sx(s, 8), 28.8, 2.2, 1.3, c.main, { group: g.curGroup }); });
    g.group(); g.ellipse(16, bodyY, bodyRX, bodyRY, c.main);
    if (!back) g.ellipse(16, bodyY + 2.8, bodyRX * 0.55, bodyRY * 0.55, c.belly, { paint: true });
    sym((s) => { g.group(); g.capsule(sx(s, 4.2), bodyY + 2, 2.5, sx(s, 4.4), 28.8, 2.1, c.main); g.ellipse(sx(s, 4.4), 29, 2.4, 1.3, c.main, { group: g.curGroup }); if (has('claws')) clawRow(x, sx(s, 4.4), 29.8); });
  } else {
    sym((s) => { g.group(); if (tall) g.ellipse(sx(s, 7), 25.4, 4.4, 4.2, c.main); else g.ellipse(sx(s, bodyRX * 0.85), 26.5, 3.4, 3, c.main); });
    g.group(); g.ellipse(16, bodyY, bodyRX, bodyRY, c.main);
    if (!back) g.ellipse(16, bodyY + (tall ? -1.5 : 1.6), bodyRX * (tall ? 0.5 : 0.58), bodyRY * 0.7, c.belly, { paint: true });
    if (!back && tall) sym((s) => {
      g.group(); g.capsule(sx(s, 3), bodyY - 3, 2.3, sx(s, 3.3), 28, 1.9, c.main);
      g.group(); g.ellipse(sx(s, 3.3), 28.6, 2.5, 1.6, c.main);
      if (has('claws')) clawRow(x, sx(s, 3.3), 29.6);
      else { g.line(sx(s, 3.3) - 0.6, 28.8, sx(s, 3.3) - 0.6, 29.6, c.main, 4); g.line(sx(s, 3.3) + 0.6, 28.8, sx(s, 3.3) + 0.6, 29.6, c.main, 4); }
    });
    if (!back && !tall) sym((s) => {
      g.group(); g.ellipse(sx(s, 3), 28.4, has('claws') ? 2.8 : 2.3, 1.7, c.main);
      if (has('claws')) clawRow(x, sx(s, 3), 29.6);
      else { g.line(sx(s, 3) - 0.6, 28.6, sx(s, 3) - 0.6, 29.6, c.main, 4); g.line(sx(s, 3) + 0.6, 28.6, sx(s, 3) + 0.6, 29.6, c.main, 4); }
    });
  }
  // ---- padrões do corpo
  pattern(x, p.pattern, 16, bodyY, bodyRX, bodyRY);
  if (has('shell')) {
    // carapaça em cinta: faixas curvas de cima a baixo, barriga clara aparece embaixo
    const top = bodyY - bodyRY, h = bodyRY * (back ? 2 : 1.25);
    g.ellipse(16, top + h * 0.5, bodyRX * 1.05, h * 0.62, c.sec, { paint: true });
    const bands = back ? 5 : 3;
    for (let i = 1; i <= bands; i++) {
      const yb = top + i * h / (bands + 0.6);
      g.line(16 - bodyRX, yb - 1.2, 16, yb + 0.4, c.sec, 4); g.line(16, yb + 0.4, 16 + bodyRX, yb - 1.2, c.sec, 4);
      g.line(16 - bodyRX, yb - 0.2, 16, yb + 1.4, c.sec, 1); g.line(16, yb + 1.4, 16 + bodyRX, yb - 0.2, c.sec, 1);
    }
    if (has('crystal') || p.gems) for (let i = -1; i <= 1; i++) g.ellipse(16 + i * bodyRX * 0.55, top + h * 0.35, 0.8, 0.8, c.acc, { paint: true, tone: 0 });
  }
  if (has('scales')) scales(x, 16, bodyY - (stand ? 1 : 0.5), bodyRX, bodyRY * (back ? 1 : 0.62), back);
  if (has('wool')) { g.group(); for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + i * 0.13); g.ellipse(16 + Math.cos(a) * bodyRX * 0.9, bodyY + Math.sin(a) * bodyRY * 0.9, 2.4, 2.2, c.belly, { group: g.curGroup }); } }
  if (back) { // costas: listra na espinha e rabo por cima
    g.line(16, bodyY - bodyRY + 1, 16, bodyY + bodyRY - 2, c.main, 3);
    if (p.tail) tail(x, p.tail, stand ? 20 : 18, stand ? 23 : 27, lerp(0.85, 1.1, st));
  }

  // ---- cabeça
  g.group();
  if (p.ears) ears(x, p.ears, 16, hy, hr);
  g.group();
  g.ellipse(16, hy, hr, hr * 0.9, c.main);
  if (p.cheekFluff) sym((s) => g.tri(sx(s, hr - 1), hy + 1, sx(s, hr + 1.6), hy + 2.6, sx(s, hr - 2), hy + 4.5, c.main, { group: g.curGroup }));
  const mask = p.pattern === 'mask';
  if (!back && mask) sym((s) => g.ellipse(sx(s, hr * 0.42), hy - 0.4, hr * 0.38, hr * 0.3, c.dark, { paint: true }));
  if (has('shell')) { g.ellipse(16, hy - hr * 0.7, hr * 0.85, hr * 0.42, c.sec, { paint: true }); g.line(16 - hr * 0.6, hy - hr * 0.55, 16 + hr * 0.6, hy - hr * 0.55, c.sec, 4); }
  if (has('scales')) scales(x, 16, hy - hr * 0.55, hr * 0.95, hr * 0.42, true);
  if (p.pattern === 'stripes') for (const dx of [-2.4, 0, 2.4]) g.line(16 + dx, hy - hr * 0.88, 16 + dx * 0.8, hy - hr * 0.5, c.dark, 3);
  if (p.pattern === 'rosettes' && !back) for (const [dx, dy] of [[-2.4, -0.62], [0, -0.78], [2.4, -0.62]]) g.ellipse(16 + dx, hy + dy * hr, 0.8, 0.7, c.dark, { paint: true, tone: 2 });
  if (p.pattern === 'rosettes' && back) for (let i = 0; i < 4; i++) g.ellipse(16 + (i - 1.5) * 3, hy - 2 + (i % 2) * 2, 0.9, 0.9, c.dark, { paint: true, tone: 3 });
  if (back) {
    // costas legíveis: sombra da nuca, braços nas laterais e tufos ao longo da espinha
    g.ellipse(16, hy + hr * 0.78, hr * 0.78, 1.3, c.main, { paint: true, tone: 4 });
    sym((s) => { g.group(); g.capsule(sx(s, bodyRX - 0.4), bodyY - bodyRY * 0.45, 1.5, sx(s, bodyRX + 0.9), bodyY + bodyRY * 0.45, 1.3, c.main); g.ellipse(sx(s, bodyRX + 0.9), bodyY + bodyRY * 0.55, 1.5, 1.4, c.sec, { paint: true, tone: 1 }); });
    for (let i = 0; i < 3; i++) g.ellipse(16 + (i % 2 ? 1.6 : -1.6), bodyY - bodyRY * 0.4 + i * (bodyRY * 0.55), 1.2, 0.8, c.main, { paint: true, tone: 3 });
    if (has('leaf')) sprout(x, 16, hy - hr * 0.85, lerp(1, 1.5, st));
    if (has('flame')) flame(x, 16, hy - hr * 0.95, lerp(2.4, 3.2, st));
    if (has('gem')) { /* gema só na testa */ }
    return;
  }
  // focinho
  const sn = p.snout ?? 'short';
  if (sn === 'short') { g.ellipse(16, hy + hr * 0.42, hr * 0.42, hr * 0.3, c.belly, { paint: true }); }
  else if (sn === 'long') { g.group(); g.ellipse(16, hy + hr * 0.5, hr * 0.38, hr * 0.42, c.belly); }
  else if (sn === 'pig') { g.group(); const b = p.bigSnout ? 1.35 : 1; g.ellipse(16, hy + hr * 0.42, hr * 0.36 * b, hr * 0.26 * b, c.inner); }
  else if (sn === 'trunk') { g.group(); g.chain([[16, hy + 1, 1.8], [16, hy + hr * 0.75, 1.4], [17.5, hy + hr * 1.08, 1.1]], c.main); }
  else if (sn === 'anteater') { g.group(); g.chain([[16, hy + 0.5, 2.6], [16.4, hy + hr * 0.75, 1.7], [17.6, hy + hr * 1.3, 1.2], [19, hy + hr * 1.55, 1]], c.main); g.ellipse(19, hy + hr * 1.55, 1.2, 1, c.dark, { paint: true }); }
  // olhos, nariz, boca
  const eyeY = hy - hr * 0.22;
  face(x, eyeY, hr * 0.62, { kind: p.eyes ?? (st >= 1 ? 'fierce' : p.sleepy ? 'sleepy' : 'cute'), mouth: 'none' });
  const ny = sn === 'anteater' ? hy + hr * 1.5 : sn === 'trunk' ? hy + hr * 1.1 : hy + hr * 0.3;
  const nx = sn === 'trunk' ? 17.5 : sn === 'anteater' ? 19.4 : 16;
  if (sn !== 'trunk') { g.solid(g.gx(nx) - 1, g.gy(ny), '#2a1830'); g.solid(g.gx(nx), g.gy(ny), '#2a1830'); }
  if (sn === 'pig') { g.solid(g.gx(nx) - 1, g.gy(ny) + 1, '#2a1830'); g.solid(g.gx(nx) + 1, g.gy(ny) + 1, '#2a1830'); }
  const my = sn === 'anteater' ? ny - 3 : hy + hr * 0.55;
  if (g.k >= 0.6 && sn !== 'anteater') {
    const m = p.mouth ?? (st >= 1 ? 'fang' : 'w');
    if (m === 'w') { const gx0 = g.gx(16), gy0 = g.gy(my); g.solid(gx0 - 2, gy0, '#5a1830'); g.solid(gx0 - 1, gy0 + 1, '#5a1830'); g.solid(gx0, gy0, '#5a1830'); g.solid(gx0 + 1, gy0 + 1, '#5a1830'); g.solid(gx0 + 2, gy0, '#5a1830'); }
    else if (m === 'fang') { const gx0 = g.gx(16), gy0 = g.gy(my); for (let i = -2; i <= 2; i++) g.solid(gx0 + i, gy0, '#5a1830'); g.solid(gx0 - 1, gy0 + 1, '#ffffff'); g.solid(gx0 + 1, gy0 + 1, '#ffffff'); }
  }
  if (has('tusks')) sym((s) => g.capsule(sx(s, 2.2), hy + hr * 0.5, 0.7, sx(s, 3.4), hy + hr * 0.95, 0.5, c.horn, { lines: false }));
  if (p.whiskers && g.k >= 0.8) sym((s) => { const y0 = g.gy(hy + hr * 0.35); const x0 = s < 0 ? g.gx(16 - hr * 0.7) : g.gx(16 + hr * 0.7); g.solid(x0 + s * 0, y0, '#3a2a40'); g.solid(x0 + s * 1, y0 - 1, '#3a2a40'); g.solid(x0 + s * 1, y0 + 1, '#3a2a40'); });
  // extras na cabeça
  if (has('leaf')) sprout(x, 16, hy - hr * 0.85, lerp(1, 1.5, st));
  if (has('flame')) flame(x, 16, hy - hr * 0.95, lerp(2.4, 3.2, st));
  if (has('gem')) { const gx0 = g.gx(16) - 1, gy0 = g.gy(hy - hr * 0.62); g.solid(gx0, gy0, x.c.acc[1]); g.solid(gx0 + 1, gy0, x.c.acc[2]); g.solid(gx0, gy0 + 1, x.c.acc[2]); g.solid(gx0 + 1, gy0 + 1, x.c.acc[3]); g.solid(gx0, gy0 - 1, '#ffffff'); }
  if (has('gflame')) flame(x, 16, hy - hr * 0.95, lerp(2.6, 3.6, st), mkRamp('#22c55e'));
  if (has('crescent')) { const gx0 = g.gx(16), gy0 = g.gy(hy - hr * 0.7); g.solid(gx0 - 1, gy0, '#fde68a'); g.solid(gx0, gy0 + 1, '#fde68a'); g.solid(gx0 + 1, gy0 + 1, '#fde68a'); g.solid(gx0 + 2, gy0, '#fde68a'); }
  if (st >= 1 && p.horns) sym((s) => { g.group(); g.poly([[sx(s, hr * 0.3), hy - hr * 0.7], [sx(s, hr * 0.7), hy - hr * 1.6], [sx(s, hr * 0.68), hy - hr * 0.6]], c.horn); });
}

/** Placas sobrepostas (pangolim): cada fileira desenha a borda de baixo de cada escama. */
function scales(x: Ctx, cx: number, cy: number, rx: number, ry: number, full: boolean) {
  const { g, c } = x;
  g.ellipse(cx, cy - (full ? 0 : ry * 0.4), rx * 1.04, ry * (full ? 1 : 1.2), c.sec, { paint: true });
  const rows = Math.max(2, Math.round(ry * 2 / 2.6));
  for (let r = 0; r < rows; r++) {
    const yy = cy - ry + 1.4 + r * 2.6;
    for (let i = -3; i <= 3; i++) {
      const xx = cx + i * 2.8 + (r % 2) * 1.4;
      g.line(xx - 1.2, yy + 0.6, xx, yy + 1.2, c.sec, 4); g.line(xx, yy + 1.2, xx + 1.2, yy + 0.6, c.sec, 4);
      g.line(xx - 0.6, yy - 0.6, xx + 0.4, yy - 0.6, c.sec, 1);
    }
  }
}

function clawRow(x: Ctx, cx: number, cy: number) {
  const { g, c } = x;
  for (const dx of [-1.2, 0, 1.2]) g.capsule(cx + dx, cy - 1, 0.5, cx + dx * 1.3, cy + 0.6, 0.35, c.horn, { lines: false });
}

/** Broto de folhas no topo da cabeça. */
export function sprout(x: Ctx, cx: number, cy: number, z: number) {
  const { g, c } = x;
  const leaf = mkRamp('#4ade80');
  const lr = c.acc[2] ? c.acc : leaf;
  g.group();
  g.capsule(cx, cy + 1, 0.5 * z, cx, cy - 1.6 * z, 0.4 * z, mkRamp('#3f8f3a'));
  g.group(); leafShape(x, cx - 2.2 * z, cy - 2.6 * z, 2.8 * z, 1.4 * z, -1.0, lr);
  g.group(); leafShape(x, cx + 2.2 * z, cy - 2.6 * z, 2.8 * z, 1.4 * z, 1.0, lr);
}

/** Flor (pétalas em volta de um miolo). */
export function flowerTop(x: Ctx, cx: number, cy: number, r: number, petal: Ramp) {
  const { g } = x;
  g.group();
  for (let i = 0; i < 6; i++) { const a = Math.PI * 2 * i / 6 - Math.PI / 2; g.ellipse(cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75, r * 0.5, r * 0.5, petal, { group: g.curGroup }); }
  g.group(); g.ellipse(cx, cy, r * 0.42, r * 0.42, mkRamp('#facc15'));
}

export function pattern(x: Ctx, kind: string | undefined, cx: number, cy: number, rx: number, ry: number) {
  const { g, c, rnd } = x;
  if (!kind) return;
  if (kind === 'spots' || kind === 'rosettes') {
    const pts = [[-0.55, -0.45], [0.5, -0.5], [-0.75, 0.1], [0.72, 0.05], [-0.2, -0.75], [0.25, -0.7]];
    for (const [ux, uy] of pts) {
      const px = cx + ux * rx, py = cy + uy * ry;
      if (kind === 'rosettes') { g.ellipse(px, py, 1.7, 1.5, c.dark, { paint: true, tone: 2 }); g.ellipse(px, py, 0.8, 0.7, c.main, { paint: true, tone: 3 }); }
      else g.ellipse(px + (rnd() - 0.5) * 0.6, py, 1.1, 0.9, c.sec, { paint: true });
    }
  } else if (kind === 'stripes') {
    for (const ux of [-0.62, -0.25, 0.25, 0.62]) g.line(cx + ux * rx, cy - ry * 0.85, cx + ux * rx * 0.9, cy - ry * 0.2, c.dark, 3);
  } else if (kind === 'sash') {
    g.poly([[cx - rx, cy - ry * 0.2], [cx + rx * 0.2, cy - ry], [cx + rx * 0.6, cy - ry * 0.7], [cx - rx * 0.6, cy + ry * 0.4]], c.dark, { paint: true });
    g.line(cx - rx * 0.6, cy + ry * 0.4, cx + rx * 0.6, cy - ry * 0.7, c.belly, 1);
  } else if (kind === 'socks') {
    // nada no corpo
  }
}

// ---------------------------------------------------------------- bípede
// p.ears, p.tail, p.gloves, p.headband, p.belt, p.pants, p.hair, p.arms ('long'|'normal'|'big'), p.feet ('back'),
// p.helmet, p.horns, p.snout
export function biped(x: Ctx) {
  const { g, c, back, st, p } = x;
  const hr = lerp(7.4, 6.2, st);
  const hy = lerp(10.5, 8.8, st);
  const bodyY = lerp(21, 19.5, st);
  const brx = lerp(5.2, 6.8, st), bry = lerp(5, 6.4, st);
  const armLong = p.arms === 'long';
  if (!back && p.tail) tail(x, p.tail, 20, bodyY + 3, lerp(0.8, 1.05, st));
  if (p.cape) { g.group(); g.poly([[16 - brx, bodyY - bry + 1], [16 + brx, bodyY - bry + 1], [16 + brx + 3, 29], [16 - brx - 3, 29]], c.sec); }
  // pernas
  sym((s) => {
    g.group();
    g.capsule(sx(s, 2.6), bodyY + 2, 2.1, sx(s, 3), 27.8, 1.9, p.pants ? c.sec : c.main);
    g.group();
    const fx = p.feet === 'back' ? sx(s, 3) - s * 1.4 : sx(s, 3.4);
    g.ellipse(fx, 28.9, 2.5, 1.4, p.boots ? c.dark : c.main);
  });
  // corpo
  g.group();
  g.ellipse(16, bodyY, brx, bry, c.main);
  if (!back) g.ellipse(16, bodyY + 1, brx * 0.6, bry * 0.7, c.belly, { paint: true });
  if (p.armor) { g.ellipse(16, bodyY - 0.5, brx * 1.02, bry * 0.85, c.sec, { paint: true }); if (!back) { g.line(16, bodyY - bry + 1, 16, bodyY + bry * 0.6, c.sec, 4); g.ellipse(16, bodyY - 1, 1.3, 1.3, c.acc, { paint: true, tone: 1 }); } }
  if (p.belt) { g.ellipse(16, bodyY + bry * 0.55, brx * 1.1, 1.1, c.acc, { paint: true }); }
  if (p.pants) g.ellipse(16, bodyY + bry * 0.95, brx * 1.05, bry * 0.45, c.sec, { paint: true });
  if (back) { g.line(16, bodyY - bry + 1, 16, bodyY + bry - 1, c.main, 3); if (p.tail) tail(x, p.tail, 18, bodyY + 3, lerp(0.8, 1.05, st)); }
  // braços
  sym((s) => {
    g.group();
    const ax = sx(s, brx - 0.6), ay = bodyY - bry * 0.4;
    const hx = sx(s, brx + (armLong ? 2.4 : 2.2)), hyy = armLong ? 27 : bodyY + 3.2;
    g.capsule(ax, ay, 1.7, hx, hyy, 1.4, c.main);
    g.group();
    if (p.gloves) { g.ellipse(hx, hyy + 0.3, 2.5 * lerp(1, 1.25, st), 2.3 * lerp(1, 1.25, st), c.acc); }
    else if (armLong) { g.ellipse(hx, hyy + 0.6, 1.8, 1.6, c.main); g.capsule(hx - 1, hyy + 1, 0.5, hx - 1.6, hyy + 2.4, 0.4, c.horn, { lines: false }); g.capsule(hx + 1, hyy + 1, 0.5, hx + 1.4, hyy + 2.4, 0.4, c.horn, { lines: false }); }
    else g.ellipse(hx, hyy + 0.3, 1.9, 1.8, c.main);
  });
  // cabeça
  g.group();
  if (p.ears) ears(x, p.ears, 16, hy, hr);
  if (p.hair === 'flame') { g.group(); g.poly([[16 - hr, hy], [16 - hr * 0.9, hy - hr * 1.5], [16 - hr * 0.3, hy - hr * 0.9], [16, hy - hr * 1.9], [16 + hr * 0.4, hy - hr * 0.9], [16 + hr, hy - hr * 1.6], [16 + hr * 1.05, hy]], c.acc); }
  g.group();
  g.ellipse(16, hy, hr, hr * 0.92, p.skinFace && !back ? c.main : c.main);
  if (p.helmet) { g.ellipse(16, hy - hr * 0.4, hr * 1.05, hr * 0.65, c.sec, { paint: true }); g.group(); g.poly([[15, hy - hr * 0.9], [16, hy - hr * 1.8], [17, hy - hr * 0.9]], c.acc); }
  if (p.headband) { g.ellipse(16, hy - hr * 0.5, hr * 1.02, 1.1, c.acc, { paint: true }); if (back) { g.group(); g.capsule(16, hy - hr * 0.4, 0.8, 17.5, hy + 3, 0.6, c.acc); } }
  if (p.hair === 'tuft') { g.group(); g.poly([[13, hy - hr * 0.8], [15, hy - hr * 1.45], [16.5, hy - hr * 0.9], [18.5, hy - hr * 1.3], [19, hy - hr * 0.7]], c.dark); }
  if (st >= 1 && p.horns) sym((s) => { g.group(); g.poly([[sx(s, hr * 0.35), hy - hr * 0.7], [sx(s, hr * 0.85), hy - hr * 1.55], [sx(s, hr * 0.75), hy - hr * 0.55]], c.horn); });
  if (back) return;
  if (p.faceMask !== false) g.ellipse(16, hy + hr * 0.18, hr * 0.72, hr * 0.62, c.belly, { paint: true });
  if (p.mask) sym((s) => g.ellipse(sx(s, hr * 0.36), hy + hr * 0.02, hr * 0.32, hr * 0.2, c.dark, { paint: true, rot: -s * 0.35 }));
  if (p.snout === 'muzzle') { g.group(); g.ellipse(16, hy + hr * 0.45, hr * 0.42, hr * 0.32, c.belly); }
  face(x, hy - hr * 0.08, hr * 0.5, { kind: p.eyes ?? (p.sleepy ? 'sleepy' : st >= 1 ? 'fierce' : 'cute'), mouth: p.mouth ?? (st >= 1 ? 'grin' : 'smile'), mouthY: hy + hr * 0.52, blush: !p.helmet });
  if (p.snout === 'muzzle') { g.solid(g.gx(16) - 1, g.gy(hy + hr * 0.32), '#2a1830'); g.solid(g.gx(16), g.gy(hy + hr * 0.32), '#2a1830'); }
}
