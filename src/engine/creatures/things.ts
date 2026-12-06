// Seres de matéria: robôs e objetos vivos (latinha, parafuso, robô boxeador,
// engrenagem, rebite, farol, cabaça, bigorna), pedras e cristais, plantas
// (mandrágora, toco do cerrado, coral, pinheiro, orquídea) e insetos.
import { Ramp, mkRamp, WHITE } from './core';
import { Ctx, sym, sx, face } from './kit';
import { flame, leafShape, flowerTop } from './mammals';
import { wing } from './birds';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const METAL = () => mkRamp('#9aa6b5');

function feet(x: Ctx, dx: number, r: Ramp, w = 2.4) { const { g } = x; sym((s) => { g.group(); g.ellipse(sx(s, dx), 29, w, 1.3, r); }); }
function bolt(x: Ctx, gx: number, gy: number) { x.g.solid(gx, gy, '#e5e7eb'); }

// ---------------------------------------------------------------- robôs e objetos
export function robot(x: Ctx) {
  const { g, c, back, st, p } = x;
  const kind = p.kind as string;
  const z = lerp(0.93, 1.05, st);
  if (kind === 'can') {
    const w = 6.5 * z, top = 30 - 18 * z, bot = 28;
    if (p.tail) { g.group(); g.chain([[20, 26, 2], [25, 25, 1.6], [27, 20, 1]], c.main); g.group(); g.poly([[26, 21], [28, 16], [29, 21]], c.acc); sym((s) => { g.group(); g.poly([[sx(s, 5), top + 2], [sx(s, 12), top - 4], [sx(s, 11), top + 4]], c.sec); }); }
    feet(x, 3.4, c.sec);
    sym((s) => { g.group(); g.capsule(sx(s, w), top + 7, 1, sx(s, w + 2.4), top + 11, 0.9, METAL()); });
    g.group();
    g.poly([[16 - w, bot], [16 - w, top + 1], [16 + w, top + 1], [16 + w, bot]], c.main, { shade: 'bevel' });
    g.ellipse(16, top + 1, w, 1.8, c.main, { group: g.curGroup, tone: 0 });
    g.ellipse(16, top + 1, w * 0.7, 1, c.main, { paint: true, tone: 3 });
    for (const yy of [top + 3.5, bot - 2]) g.line(16 - w, yy, 16 + w, yy, c.main, 3);
    g.poly([[16 - w, top + 4.5], [16 + w, top + 4.5], [16 + w, top + 9.5], [16 - w, top + 9.5]], c.acc, { paint: true });
    // folhinhas no cabelo
    g.group(); leafShape(x, 14, top - 2, 2.6, 1.3, -0.7, mkRamp('#4ade80')); g.group(); leafShape(x, 18, top - 2.4, 2.6, 1.3, 0.7, mkRamp('#4ade80'));
    if (st >= 0.5) { g.group(); g.capsule(16, top, 0.4, 16, top - 4, 0.4, METAL()); g.ellipse(16, top - 4.6, 1, 1, c.acc, { group: g.curGroup }); }
    if (back) return;
    face(x, top + 5.6, w * 0.7, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: top + 9.6 });
    return;
  }
  if (kind === 'screw') {
    const top = 30 - 20 * z;
    // corpo de rosca afunilando para baixo
    g.group();
    g.poly([[16 - 4 * z, top + 7], [16 + 4 * z, top + 7], [16 + 1.5, 28.5], [16 - 1.5, 28.5]], c.main);
    for (let i = 0; i < 6; i++) { const yy = top + 8.5 + i * 2.6 * z; g.line(16 - 4.2 * z + i * 0.5, yy, 16 + 4.2 * z - i * 0.5, yy - 1.4, c.main, i % 2 ? 4 : 1); }
    // braços de chave
    sym((s) => { g.group(); g.capsule(sx(s, 4 * z), top + 9, 0.9, sx(s, 9 * z), top + 13, 0.8, METAL()); g.group(); g.ellipse(sx(s, 9.6 * z), top + 13.5, 1.6, 1.6, c.acc); });
    // cabeça sextavada
    g.group();
    const hr = 8.4 * z;
    g.poly(Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3 + Math.PI / 6; return [16 + Math.cos(a) * hr, top + 3 + Math.sin(a) * hr * 0.75] as [number, number]; }), c.main);
    g.ellipse(16, top + 0.5, hr * 0.8, hr * 0.28, c.main, { paint: true, tone: 0 });
    g.line(16 - hr * 0.5, top + 0.5, 16 + hr * 0.5, top + 0.5, c.main, 4);
    if (st >= 1) { g.group(); g.poly([[16 - hr, top + 2], [16 - hr - 3, top - 2], [16 - hr + 1, top + 4]], c.acc); g.group(); g.poly([[16 + hr, top + 2], [16 + hr + 3, top - 2], [16 + hr - 1, top + 4]], c.acc); }
    if (back) return;
    face(x, top + 2.4, hr * 0.62, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: top + 5.8 });
    return;
  }
  if (kind === 'boxer' || kind === 'bot') {
    const boxer = kind === 'boxer';
    const top = 30 - 23 * z;
    const hw = 6.4 * z, hh = 5.6 * z, bw = 5.4 * z + st, bh = 6.2 * z;
    // antena de raio
    g.group(); g.capsule(16, top + 1, 0.5, 16, top - 2.5, 0.5, METAL());
    if (boxer) { g.group(); g.poly([[15, top - 6], [18, top - 6], [16.6, top - 4], [18.4, top - 4], [15.2, top], [16.2, top - 2.8], [14.6, top - 2.8]], c.acc); }
    else { g.group(); g.ellipse(16, top - 3, 1.3, 1.3, c.acc, { gloss: true }); }
    // pernas
    sym((s) => { g.group(); g.poly([[sx(s, 1.4), top + hh * 2 + bh], [sx(s, 4), top + hh * 2 + bh], [sx(s, 4), 28], [sx(s, 1.4), 28]], c.sec); g.group(); g.ellipse(sx(s, 3), 28.8, 2.6, 1.3, c.sec); });
    // corpo
    g.group();
    const by0 = top + hh * 2;
    g.poly([[16 - bw, by0], [16 + bw, by0], [16 + bw - 0.5, by0 + bh * 1.6], [16 - bw + 0.5, by0 + bh * 1.6]], c.main);
    if (!back) { g.poly([[16 - bw * 0.55, by0 + 1.5], [16 + bw * 0.55, by0 + 1.5], [16 + bw * 0.55, by0 + 5.5], [16 - bw * 0.55, by0 + 5.5]], mkRamp('#1e293b'), { paint: true }); g.ellipse(16, by0 + 3.5, 1.4, 1.4, c.acc, { paint: true, tone: 1 }); }
    for (const [dx, dy] of [[-bw + 1, 1], [bw - 1.5, 1], [-bw + 1, bh * 1.3], [bw - 1.5, bh * 1.3]]) bolt(x, g.gx(16 + dx), g.gy(by0 + dy));
    // braços com luvas ou garras
    sym((s) => {
      g.group(); g.capsule(sx(s, bw), by0 + 2, 1.2, sx(s, bw + 2.6), by0 + 7, 1.1, METAL());
      g.group();
      if (boxer) g.ellipse(sx(s, bw + 3), by0 + 8.5, 2.6 * (1 + st * 0.3), 2.4 * (1 + st * 0.3), mkRamp('#ef4444'));
      else { g.ellipse(sx(s, bw + 3), by0 + 8.5, 1.8, 1.8, c.sec); g.line(sx(s, bw + 3), by0 + 8.5, sx(s, bw + 3.4), by0 + 10.5, c.sec, 4); }
    });
    // cabeça
    g.group();
    g.poly([[16 - hw, top], [16 + hw, top], [16 + hw, top + hh * 2 - 0.5], [16 - hw, top + hh * 2 - 0.5]], c.main);
    g.ellipse(16, top + 0.6, hw * 0.95, 0.8, c.main, { paint: true, tone: 0 });
    if (st >= 1 && !boxer) { sym((s) => { g.group(); g.poly([[sx(s, hw - 1), top], [sx(s, hw + 1.5), top - 3.5], [sx(s, hw + 1), top + 3]], c.acc); }); }
    if (back) { g.ellipse(16, top + hh, 2.4, 2, c.sec, { paint: true, tone: 3 }); return; }
    // viseira com olhos de LED
    g.poly([[16 - hw + 1.4, top + 2.4], [16 + hw - 1.4, top + 2.4], [16 + hw - 1.4, top + hh * 2 - 2.4], [16 - hw + 1.4, top + hh * 2 - 2.4]], mkRamp('#1e293b'), { paint: true, tone: 2 });
    face(x, top + hh * 0.7, hw * 0.55, { kind: g.k >= 0.6 ? 'led' : 'tiny', mouth: 'none', blush: false });
    for (const dx of [-hw, hw - 1]) bolt(x, g.gx(16 + dx + 0.6), g.gy(top + 1.2));
    return;
  }
  if (kind === 'gear') {
    const cy = 30 - 12 * z, R = 9 * z;
    if (p.wings) sym((s) => { g.group(); g.poly([[sx(s, R * 0.6), cy - 2], [sx(s, R + 6), cy - 10], [sx(s, R + 7), cy - 2], [sx(s, R + 3), cy + 1]], c.sec); g.line(sx(s, R * 0.7), cy - 1.5, sx(s, R + 6), cy - 9.5, c.sec, 1); });
    feet(x, 4, c.sec);
    g.group();
    const teeth = 8;
    for (let i = 0; i < teeth; i++) { const a = i * Math.PI * 2 / teeth; const ca = Math.cos(a), sa = Math.sin(a); const w = 1.8 * z; g.poly([[16 + ca * R * 0.8 - sa * w, cy + sa * R * 0.8 + ca * w], [16 + ca * (R + 2.2 * z) - sa * w * 0.8, cy + sa * (R + 2.2 * z) + ca * w * 0.8], [16 + ca * (R + 2.2 * z) + sa * w * 0.8, cy + sa * (R + 2.2 * z) - ca * w * 0.8], [16 + ca * R * 0.8 + sa * w, cy + sa * R * 0.8 - ca * w]], c.main, { group: g.curGroup }); }
    g.ellipse(16, cy, R, R, c.main, { group: g.curGroup });
    g.ellipse(16, cy, R * 0.72, R * 0.72, c.main, { paint: true, tone: 3 });
    g.ellipse(16, cy, R * 0.62, R * 0.62, c.main, { paint: true, light: 0.15 });
    if (st >= 0.5) { g.group(); const r2 = 4 * z; g.ellipse(16 + R * 0.9, cy - R * 0.9, r2, r2, c.sec); g.ellipse(16 + R * 0.9, cy - R * 0.9, r2 * 0.4, r2 * 0.4, c.sec, { paint: true, tone: 4 }); }
    if (back) { g.ellipse(16, cy, 2, 2, c.sec, { paint: true, tone: 4 }); return; }
    face(x, cy - 1.2, R * 0.55, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: cy + 2.8 });
    return;
  }
  if (kind === 'lighthouse') {
    const top = 30 - 24 * z, w0 = 4 * z, w1 = 6.4 * z;
    // facho de luz
    feet(x, 4, c.sec, 2.6);
    // torre listrada
    g.group();
    g.poly([[16 - w0, top + 7], [16 + w0, top + 7], [16 + w1, 28.5], [16 - w1, 28.5]], c.main);
    for (let i = 0; i < 3; i++) { const y0 = top + 9 + i * 6 * z; g.poly([[0, y0], [32, y0], [32, y0 + 2.6 * z], [0, y0 + 2.6 * z]], c.sec, { paint: true }); }
    // varanda e lanterna
    g.group(); g.poly([[16 - w0 - 1.6, top + 6], [16 + w0 + 1.6, top + 6], [16 + w0 + 1.6, top + 7.6], [16 - w0 - 1.6, top + 7.6]], c.sec);
    g.group(); g.poly([[16 - w0 + 0.6, top + 1], [16 + w0 - 0.6, top + 1], [16 + w0 - 0.6, top + 6], [16 - w0 + 0.6, top + 6]], c.acc, { tone: 1 });
    g.ellipse(16, top + 3.5, 1.6, 1.6, WHITE, { paint: true, tone: 0 });
    g.group(); g.poly([[16 - w0, top + 1.2], [16, top - 3], [16 + w0, top + 1.2]], c.sec);
    if (back) return;
    face(x, top + 12 * z, w0 * 0.9, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: top + 16 * z });
    return;
  }
  if (kind === 'gourd') {
    const cy = 30 - 8 * z;
    // arco de berimbau atrás
    g.group(); g.chain([[16 + 7 * z, 29, 0.7], [16 + 9.5 * z, 18, 0.7], [16 + 8 * z, 6 - st * 3, 0.6]], mkRamp('#a16207'));
    g.line(16 + 7 * z, 28.5, 16 + 8 * z, 6.5 - st * 3, mkRamp('#e5e7eb'), 1, false);
    feet(x, 3.4, c.sec);
    // cabaça: bola grande + pescoço
    g.group();
    g.ellipse(16, cy, 8 * z, 7.5 * z, c.main);
    g.ellipse(16, cy - 9 * z, 4.6 * z, 4.4 * z, c.main, { group: g.curGroup });
    g.ellipse(16, cy + 2, 5 * z, 4 * z, c.belly, { paint: true });
    for (const dx of [-4, 4]) g.line(16 + dx * z, cy - 5 * z, 16 + dx * 1.2 * z, cy + 5 * z, c.main, 3);
    g.group(); g.capsule(16, cy - 13 * z, 0.8, 16.6, cy - 15.5 * z, 0.6, mkRamp('#65a30d'));
    g.group(); leafShape(x, 18.6, cy - 15 * z, 2, 1, 1.2, mkRamp('#4ade80'));
    if (st >= 0.5) sym((s) => { g.group(); g.capsule(sx(s, 7 * z), cy - 2, 1, sx(s, 10 * z), cy + 1, 0.9, c.main); });
    if (st >= 1) { g.group(); g.ellipse(16, cy - 12.4 * z, 4.8 * z, 1.4, c.acc); }
    if (back) return;
    face(x, cy - 9.6 * z, 3.6 * z, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'open', mouthY: cy - 6.6 * z });
    return;
  }
  if (kind === 'anvil') {
    const top = 30 - 18 * z;
    // martelo erguido
    g.group(); g.capsule(16 + 7 * z, top + 6, 0.8, 16 + 10 * z, top - 4, 0.8, mkRamp('#a16207'));
    g.group(); g.poly([[16 + 7.5 * z, top - 4], [16 + 13 * z, top - 6], [16 + 13.6 * z, top - 3], [16 + 8.2 * z, top - 1]], METAL());
    feet(x, 4, c.sec, 2.8);
    g.group();
    g.poly([[16 - 4 * z, 28.5], [16 - 3 * z, top + 9], [16 + 3 * z, top + 9], [16 + 4 * z, 28.5]], c.main);
    g.poly([[16 - 10 * z, top + 1], [16 + 7 * z, top + 1], [16 + 7 * z, top + 9], [16 - 6 * z, top + 9], [16 - 8 * z, top + 5]], c.main, { group: g.curGroup });
    g.line(16 - 9 * z, top + 1.2, 16 + 7 * z, top + 1.2, c.main, 0);
    flame(x, 16 - 1, top - 2.5, lerp(2.4, 3.4, st));
    if (st >= 1) { flame(x, 16 - 7 * z, top - 1, 2); }
    if (back) return;
    face(x, top + 4.4, 5.2 * z, { kind: 'fierce', mouth: 'grin', mouthY: top + 7.4 });
    return;
  }
}

// ---------------------------------------------------------------- pedras e cristais
export function rock(x: Ctx) {
  const { g, c, back, st, p } = x;
  const kind = p.kind as string;
  const z = lerp(0.93, 1.05, st);
  if (kind === 'crystal') {
    const base = 28.5;
    const shards: [number, number, number][] = st >= 1 ? [[-8, 10, 3], [8, 11, 3], [-4, 17, 3.4], [4, 18, 3.4], [0, 23, 4.4]] : st >= 0.5 ? [[-5.5, 11, 2.8], [5.5, 12, 2.8], [0, 19, 4]] : [[-4, 9, 2.4], [4, 9, 2.4], [0, 15, 3.6]];
    for (const [dx, h, w] of shards) { g.group(); g.poly([[16 + dx - w, base], [16 + dx - w, base - h * 0.75], [16 + dx, base - h], [16 + dx + w, base - h * 0.75], [16 + dx + w, base]], dx === 0 ? c.main : c.sec); g.line(16 + dx, base - h + 1, 16 + dx, base - 1, dx === 0 ? c.main : c.sec, 0); }
    g.group(); g.ellipse(16, base, 9 * z, 2, mkRamp('#78716c'));
    if (back) return;
    const big = shards[shards.length - 1];
    face(x, base - big[1] * 0.5, big[2] * 0.95, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: base - big[1] * 0.5 + 3.4 });
    return;
  }
  if (kind === 'golem') {
    // monte de cascalho com braços de pedras
    const top = 30 - 22 * z;
    const pebble = (cx: number, cy: number, r: number, rr: Ramp = c.main) => { g.group(); g.ellipse(cx, cy, r, r * 0.85, rr); };
    sym((s) => { pebble(sx(s, 4), 27.5, 3); });
    pebble(16, top + 13 * z, 7.5 * z);
    sym((s) => { pebble(sx(s, 8.5 * z), top + 9 * z, 2.6); pebble(sx(s, 10.5 * z), top + 13.5 * z, 3 * (1 + st * 0.3)); });
    if (p.ice) sym((s) => { g.group(); g.poly([[sx(s, 3), top + 6], [sx(s, 6), top - 1], [sx(s, 7), top + 6]], mkRamp('#bae6fd')); });
    if (p.crystals) sym((s) => { g.group(); g.poly([[sx(s, 2), top + 4], [sx(s, 5), top - 4], [sx(s, 7), top + 5]], mkRamp('#f0abfc')); });
    pebble(16, top + 4 * z, 5.6 * z);
    g.ellipse(16 + 2, top + 2, 1.6, 1, mkRamp('#86efac'), { paint: true });
    if (back) return;
    face(x, top + 3.6 * z, 4 * z, { kind: st >= 1 ? 'fierce' : 'cute', mouth: st >= 0.5 ? 'grin' : 'smile', mouthY: top + 7 * z });
    return;
  }
  // pedregulho com musgo
  const cy = 30 - 9.5 * z;
  if (p.arms) sym((s) => { g.group(); g.ellipse(sx(s, 12), cy + 2, 3.4, 3, c.main); g.group(); g.ellipse(sx(s, 13), cy + 5.5, 2.6, 2.2, c.main); });
  feet(x, 4.5, c.sec, 2.6);
  g.group();
  g.poly([[16 - 9.5 * z, cy + 7], [16 - 10 * z, cy - 1], [16 - 6 * z, cy - 7.5 * z], [16 + 1, cy - 9 * z], [16 + 7 * z, cy - 6.5 * z], [16 + 10 * z, cy], [16 + 9 * z, cy + 7]], c.main);
  g.ellipse(16 - 3, cy - 3, 4, 3, c.main, { paint: true, tone: 1 });
  g.line(16 + 4, cy - 6, 16 + 6, cy - 2, c.main, 4); g.line(16 - 7, cy + 2, 16 - 5, cy + 5, c.main, 4);
  // musgo no topo
  g.ellipse(16 - 1, cy - 8 * z, 5 * z, 2 * z, c.acc, { paint: true });
  if (p.hat) { g.group(); g.poly([[16 - 6, cy - 7.5], [16 + 2, cy - 18], [16 + 6, cy - 7.5]], mkRamp('#6d28d9')); g.ellipse(16, cy - 7.5, 7.5, 1.6, mkRamp('#6d28d9'), { group: g.curGroup }); g.ellipse(16 + 1, cy - 12, 0.9, 0.9, mkRamp('#fde047'), { paint: true, tone: 0 }); }
  if (back) return;
  face(x, cy - 1.4, 6 * z, { kind: st >= 1 ? 'fierce' : 'cute', mouth: st >= 1 ? 'grin' : 'smile', mouthY: cy + 2.6 });
}

// ---------------------------------------------------------------- plantas
export function plant(x: Ctx) {
  const { g, c, back, st, p } = x;
  const kind = p.kind as string;
  const z = lerp(0.93, 1.05, st);
  if (kind === 'radish') {
    const cy = 30 - 10 * z;
    // folhas no topo (e hélice/asas na fase 2; dragão na 3)
    if (p.dragon) { sym((s) => { g.group(); leafShape(x, sx(s, 11), cy - 5, 6, 2.8, s * 1.0, mkRamp('#4ade80')); }); g.group(); g.chain([[20, 27, 2], [25, 26, 1.4], [27, 21, 0.8]], c.main); }
    if (p.wings) sym((s) => { g.group(); leafShape(x, sx(s, 9.5), cy - 3, 4.6, 2, s * 1.35, mkRamp('#86efac')); });
    for (const [dx, rot, L] of [[-2.6, -0.6, 4.4], [0, 0, 5.4], [2.6, 0.6, 4.4]] as [number, number, number][]) { g.group(); leafShape(x, 16 + dx * z, cy - 9.6 * z - L * 0.6, L * z, 1.8 * z, rot, c.sec); }
    // raízes-pés
    sym((s) => { g.group(); g.chain([[sx(s, 2.5), cy + 6, 1.4], [sx(s, 3.4), 28.6, 1], [sx(s, 4.6), 29.4, 0.6]], c.main); });
    g.group();
    g.ellipse(16, cy, 7.6 * z, 8 * z, c.main);
    g.poly([[16 - 4, cy + 5], [16, cy + 11 * z], [16 + 4, cy + 5]], c.main, { group: g.curGroup, tone: 3 });
    for (const yy of [cy + 2, cy + 4.5]) g.line(16 - 4, yy, 16 - 2, yy, c.main, 3);
    if (p.dragon) sym((s) => { g.group(); g.poly([[sx(s, 3), cy - 6.5], [sx(s, 6), cy - 11], [sx(s, 6), cy - 5]], c.horn); });
    if (back) return;
    face(x, cy - 1, 6 * z, { kind: st >= 1 ? 'fierce' : 'cute', mouth: st >= 1 ? 'fang' : 'o', mouthY: cy + 3 });
    return;
  }
  if (kind === 'stump') {
    const top = 30 - 16 * z;
    // galhos retorcidos com folhas
    sym((s) => { g.group(); g.chain([[sx(s, 4), top + 2, 1.2], [sx(s, 7), top - 2, 0.9], [sx(s, 9 + st * 2), top - 2.5 - st * 2, 0.6]], c.main); g.group(); g.ellipse(sx(s, 9.5 + st * 2), top - 4 - st * 2, 2.6 + st, 2 + st, mkRamp('#65a30d')); });
    if (st >= 0.5) { g.group(); g.ellipse(16, top - 4 - st * 2, 4 + st * 2, 3 + st, mkRamp('#65a30d')); g.ellipse(16 + 1, top - 5.5, 1, 1, c.acc, { paint: true, tone: 0 }); }
    // raízes-pés
    sym((s) => { g.group(); g.chain([[sx(s, 5), 26, 1.6], [sx(s, 8), 29, 1.2], [sx(s, 10), 29.4, 0.6]], c.main); });
    g.group();
    const w = 7 * z;
    g.poly([[16 - w - 1, 29], [16 - w, top + 1], [16 + w, top + 1], [16 + w + 1, 29]], c.main);
    g.ellipse(16, top + 1, w, 2.2, mkRamp('#e7c48a'), { group: g.curGroup, tone: 1 });
    g.ellipse(16, top + 1, w * 0.55, 1.1, mkRamp('#e7c48a'), { paint: true, tone: 3 });
    for (const dx of [-4.5, -1, 3.5]) g.line(16 + dx, top + 4, 16 + dx + 0.6, 28.5, c.main, 4);
    if (back) return;
    face(x, top + 7, w * 0.6, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: top + 11 });
    return;
  }
  if (kind === 'coral') {
    const base = 28.6;
    // ramos de coral
    const arms: [number, number, number, number][] = [[-6, 14, -9, 7], [6, 14, 9, 8], [-2.5, 19, -4, 8], [3, 20, 5, 10]];
    for (const [x0, h, x1, h1] of arms) { g.group(); g.chain([[16 + x0 * 0.5, base - 6, 1.6], [16 + x0, base - h * z, 1.3], [16 + x1, base - (h + h1 * 0.4) * z, 1]], i0(x0) ? c.main : c.sec); g.ellipse(16 + x1, base - (h + h1 * 0.4) * z, 1.4, 1.4, c.acc, { group: g.curGroup, tone: 1 }); }
    g.group(); g.ellipse(16, base - 4.5 * z, 7.4 * z, 5.6 * z, c.main);
    g.ellipse(16, base - 0.5, 8 * z, 1.6, mkRamp('#fde68a'), { group: g.curGroup, tone: 1 });
    for (const [u, v] of [[-0.5, -0.4], [0.4, -0.6], [0.6, 0.1]]) g.ellipse(16 + u * 7, base - 4.5 + v * 5, 0.7, 0.7, c.main, { paint: true, tone: 3 });
    if (back) return;
    face(x, base - 5.4 * z, 4.8 * z, { kind: st >= 1 ? 'round' : 'cute', mouth: 'smile', mouthY: base - 2.4 });
    return;
  }
  if (kind === 'pine') {
    const top = 30 - 25 * z;
    g.group(); g.poly([[14.5, 29], [14.5, 26], [17.5, 26], [17.5, 29]], mkRamp('#7c4a21'));
    for (let i = 2; i >= 0; i--) { g.group(); const yy = top + 5 + i * 5.5 * z, w = (4.5 + i * 2.6) * z; g.poly([[16 - w, yy + 5 * z], [16, yy - 4 * z], [16 + w, yy + 5 * z]], c.main); g.ellipse(16, yy - 3.2 * z, w * 0.4, 1.2, mkRamp('#f8fafc'), { paint: true, tone: 1 }); }
    // estrela e luzinhas
    g.group(); const sy = top - 1;
    g.poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? 1 : 2.4; return [16 + Math.cos(a) * rr, sy + Math.sin(a) * rr] as [number, number]; }), c.acc);
    if (st >= 1) for (const [dx, dy] of [[-5, 13], [4.5, 16], [-2, 20], [7, 21]]) g.ellipse(16 + dx * z, top + dy * z, 0.6, 0.6, [mkRamp('#f472b6'), mkRamp('#facc15'), mkRamp('#38bdf8')][Math.abs(dx) % 3], { paint: true, tone: 1 });
    sym((s) => { g.group(); g.ellipse(sx(s, 2.8), 29.2, 1.6, 0.9, mkRamp('#7c4a21')); });
    if (back) return;
    face(x, top + 13 * z, 4.6 * z, { kind: st >= 1 ? 'round' : 'cute', mouth: 'smile', mouthY: top + 16.6 * z });
    return;
  }
  if (kind === 'orchid') {
    const cy = 30 - 13 * z;
    // caule e folhas
    g.group(); g.capsule(16, cy + 5, 0.9, 16, 28, 0.9, mkRamp('#16a34a'));
    sym((s) => { g.group(); leafShape(x, sx(s, 5), 26.5, 4.4, 1.8, s * 1.15, mkRamp('#22c55e')); });
    // pétalas grandes em volta do rosto
    g.group();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; const R = (7 + st * 2) * z; g.ellipse(16 + Math.cos(a) * R * 0.75, cy + Math.sin(a) * R * 0.7, R * 0.52, R * 0.4, c.main, { rot: a + Math.PI / 2, group: g.curGroup }); }
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; const R = (7 + st * 2) * z; g.ellipse(16 + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.85, R * 0.18, R * 0.15, c.sec, { paint: true, tone: 2 }); }
    // lábio da orquídea embaixo
    g.group(); g.ellipse(16, cy + 6 * z, 3.4 * z, 2.4 * z, c.acc);
    g.group(); g.ellipse(16, cy, 4.6 * z, 4.4 * z, mkRamp('#fdf4ff'));
    if (back) { g.ellipse(16, cy, 3, 3, mkRamp('#86efac'), { paint: true }); return; }
    face(x, cy - 0.6, 3.6 * z, { kind: st >= 1 ? 'round' : 'cute', mouth: 'smile', mouthY: cy + 2.4 });
    return;
  }
  void flowerTop;
}
function i0(v: number) { return v < 0; }

// ---------------------------------------------------------------- insetos
export function insect(x: Ctx) {
  const { g, c, back, st, p } = x;
  const kind = p.kind as string;
  const z = lerp(0.93, 1.05, st);
  const glass = mkRamp('#dff6ff');
  const antenna = (hy: number, hr: number, tip: Ramp = c.acc, curl = false) => sym((s) => { g.group(); g.chain([[sx(s, hr * 0.3), hy - hr * 0.8, 0.45], [sx(s, hr * 0.7), hy - hr * 1.5, 0.4], [sx(s, hr * (curl ? 1.1 : 0.9)), hy - hr * 1.9, 0.35]], c.sec, { lines: false }); g.ellipse(sx(s, hr * (curl ? 1.15 : 0.95)), hy - hr * 2, 0.9, 0.9, tip, { group: g.curGroup }); });
  const legs = (y0: number, n: number, spread: number) => sym((s) => { for (let i = 0; i < n; i++) { g.group(); g.chain([[sx(s, 3), y0 + i * 2, 0.6], [sx(s, spread), y0 + i * 2 + 1.5, 0.55], [sx(s, spread + 1), 29.2 - (n - 1 - i) * 0.3, 0.5]], c.sec); } });

  if (kind === 'bee') {
    const by = 30 - 9 * z, hr = 5.8 * z, hy = by - 8 * z;
    sym((s) => { g.group(); g.ellipse(sx(s, 7 * z), by - 7 * z, 4.4 * z, 2.8 * z, glass, { rot: -s * 0.7, shade: 'flat', tone: 0 }); g.line(sx(s, 4 * z), by - 5 * z, sx(s, 10 * z), by - 9 * z, glass, 3); });
    legs(by + 2, 2, 4.5);
    g.group(); g.ellipse(16, by + 1, 6.8 * z, 6.2 * z, c.main);
    for (const v of [-1.6, 1.6, 4.6]) g.ellipse(16, by + v * z, 7 * z, 1 * z, c.sec, { paint: true });
    g.group(); g.poly([[15, by + 6.5 * z], [16, by + 9.5 * z], [17, by + 6.5 * z]], c.sec);
    antenna(hy, hr);
    g.group(); g.ellipse(16, hy, hr, hr * 0.9, c.main);
    if (st >= 1) g.ellipse(16, hy - hr * 0.6, hr * 0.6, hr * 0.3, c.sec, { paint: true });
    if (back) return;
    face(x, hy - 0.8, hr * 0.62, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: hy + hr * 0.5 });
    return;
  }
  if (kind === 'ant') {
    const z2 = z;
    legs(22, 3, 7 * z2);
    g.group(); g.ellipse(16, 26 - 1, 5.2 * z2, 4.2 * z2, c.main);
    g.group(); g.ellipse(16, 19.5, 3.4 * z2, 3 * z2, c.main);
    if (st >= 0.5) sym((s) => { g.group(); g.ellipse(sx(s, 6), 16, 4, 1.8, glass, { rot: -s * 0.6, shade: 'flat', tone: 0 }); });
    sym((s) => { g.group(); g.capsule(sx(s, 3), 19, 0.7, sx(s, 6.5), 17, 0.6, c.main); g.group(); if (st >= 1) g.ellipse(sx(s, 7.2), 16.4, 1.4, 1.2, METAL()); else leafShape(x, sx(s, 7.5), 15, 2.6, 1.4, s * 0.4, mkRamp('#4ade80')); });
    const hy = 12, hr = 5.8 * z2;
    antenna(hy, hr, c.acc, true);
    g.group(); g.ellipse(16, hy, hr, hr * 0.88, c.main);
    if (st >= 1) { g.ellipse(16, hy - hr * 0.55, hr * 0.9, hr * 0.35, mkRamp('#facc15'), { paint: true }); }
    if (back) return;
    face(x, hy - 0.6, hr * 0.62, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: hy + hr * 0.45 });
    sym((s) => { g.solid(g.gx(sx(s, 1.2)), g.gy(hy + hr * 0.8), '#5a1830'); });
    return;
  }
  if (kind === 'moth' || kind === 'butterfly') {
    const by = 30 - 11 * z, hr = 4.6 * z, hy = by - 7.5 * z;
    const W = lerp(8, 11.5, st);
    sym((s) => {
      g.group();
      g.ellipse(sx(s, W * 0.7), by - W * 0.35, W * 0.62, W * 0.55, c.sec, { rot: -s * 0.4 });
      g.ellipse(sx(s, W * 0.76), by - W * 0.38, W * 0.36, W * 0.3, c.main, { paint: true, rot: -s * 0.4 });
      g.ellipse(sx(s, W * 0.8), by - W * 0.42, W * 0.14, W * 0.14, c.acc, { paint: true, tone: 1 });
      g.group();
      g.ellipse(sx(s, W * 0.5), by + W * 0.32, W * 0.42, W * 0.38, c.sec, { rot: s * 0.4 });
      g.ellipse(sx(s, W * 0.52), by + W * 0.34, W * 0.18, W * 0.16, c.acc, { paint: true, tone: 2 });
      if (kind === 'moth' && !back) g.line(sx(s, 1.5), by - 1, sx(s, W), by - W * 0.5, c.sec, 4);
    });
    g.group(); g.ellipse(16, by + 1, 2.8 * z, 6.2 * z, c.main);
    for (let i = 0; i < 3; i++) g.line(14.5, by + i * 2 * z, 17.5, by + i * 2 * z, c.main, 3);
    if (kind === 'moth') { g.group(); g.ellipse(16, hy + 3.6, hr * 0.95, 2.2, mkRamp('#fef3c7')); }
    antenna(hy, hr, c.acc, kind === 'butterfly');
    if (kind === 'moth') sym((s) => { g.group(); g.ellipse(sx(s, hr * 0.9), hy - hr * 1.4, 1.6, 2.6, c.sec, { rot: s * 0.4 }); });
    g.group(); g.ellipse(16, hy, hr, hr * 0.9, c.main);
    if (back) return;
    face(x, hy - 0.6, hr * 0.6, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: hy + hr * 0.5 });
    return;
  }
  if (kind === 'dragonfly') {
    const hy = 12, hr = 5 * z;
    sym((s) => { for (const [dy, rot] of [[-1, -0.25], [3, 0.2]]) { g.group(); g.ellipse(sx(s, 9 * z), hy + 5 + dy, 7.5 * z, 2 * z, glass, { rot: s * rot, shade: 'flat', tone: 0 }); g.line(sx(s, 3), hy + 5 + dy, sx(s, 15 * z), hy + 5 + dy + s * rot * 4, glass, 3); } });
    g.group(); g.chain([[16, hy + 4, 2.6], [16, hy + 10, 1.8], [16, 27, 1.2], [17, 29.4, 0.8]], c.main);
    for (let i = 0; i < 5; i++) g.line(14.5, hy + 9 + i * 3.2, 17.5, hy + 9 + i * 3.2, c.main, 3);
    g.group(); g.ellipse(16, hy + 5, 3.2, 3, c.main);
    g.group(); g.ellipse(16, hy, hr * 1.1, hr * 0.85, c.main);
    if (back) return;
    face(x, hy - 1.2, hr * 0.8, { kind: 'round', mouth: 'smile', mouthY: hy + hr * 0.5 });
    return;
  }
  if (kind === 'beetle' || kind === 'firefly') {
    const firefly = kind === 'firefly';
    const by = 30 - 9.5 * z, rx = 8 * z, ry = 7 * z;

    legs(by, 3, rx + 1);
    // élitros (asas duras) com fenda
    g.group();
    g.ellipse(16, by, rx, ry, c.main, { gloss: true });
    g.line(16, by - ry + 1, 16, by + ry - 1, c.main, 4);
    if (!firefly) { g.ellipse(16 - rx * 0.45, by - ry * 0.1, rx * 0.25, ry * 0.4, c.sec, { paint: true }); g.ellipse(16 + rx * 0.45, by - ry * 0.1, rx * 0.25, ry * 0.4, c.sec, { paint: true }); }
    if (firefly) { g.group(); g.ellipse(16, by + ry * 0.62, rx * 0.62, ry * 0.42 + st * 0.6, c.acc, { gloss: true, light: 0.35 }); g.ellipse(16, by + ry * 0.62, rx * 0.35, ry * 0.22, mkRamp('#f7fee7'), { paint: true, tone: 0 }); }
    if (firefly && st >= 0.5) sym((s) => { g.group(); g.ellipse(sx(s, rx * 0.9), by - ry * 0.9, rx * 0.5, ry * 0.3, glass, { rot: -s * 0.6, shade: 'flat', tone: 0 }); });
    // cabeça e chifre
    const hy = by - ry - 2.5 * z, hr = 5 * z;
    if (!firefly) { g.group(); leafShape(x, 16, hy - hr - 2 - st * 2, 2.4 + st * 1.6, 1.3, 0, mkRamp('#86efac')); if (st >= 0.5) { g.group(); g.chain([[16, hy - hr * 0.5, 1.2], [16, hy - hr * 1.3, 0.9], [17.5, hy - hr * 1.8 - st, 0.5]], c.sec); } }
    antenna(hy, hr, firefly ? c.acc : c.sec);
    g.group(); g.ellipse(16, hy, hr * 1.05, hr * 0.85, firefly ? c.sec : c.main);
    if (back) return;
    face(x, hy - 0.4, hr * 0.62, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: hy + hr * 0.45 });
    return;
  }
  void wing;
}
