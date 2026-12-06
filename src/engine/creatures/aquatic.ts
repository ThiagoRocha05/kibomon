// Aquáticos e répteis rasteiros: peixe, arraia, golfinho, piranha, sapo,
// axolote, caranguejo-ermitão, morsa, serpentes e jabuti.
import { Ramp, mkRamp } from './core';
import { Ctx, sym, sx, face, eyeKind } from './kit';
import { eye, mouth, blush } from './core';
import { flame, leafShape } from './mammals';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Olho único de perfil (peixes vistos de lado). */
function sideEye(x: Ctx, cx: number, cy: number) {
  if (x.back) return;
  const g = x.g;
  const kind = eyeKind(x, x.st >= 1 ? 'fierce' : 'round');
  eye(g, Math.round(g.X(cx)) - 1, Math.round(g.Y(cy)) - 1, kind, x.iris, false, x.c.main);
}

// ---------------------------------------------------------------- peixe (de lado, olhando para a esquerda)
// p.kind: (padrão)|ray|dolphin|piranha ; p.fins: frill|long|crown
export function fish(x: Ctx) {
  const { g, c, back, st, p } = x;
  if (back) g.flip = true; // de costas: nada para o outro lado
  const kind = p.kind ?? 'fish';
  // desloca o corpo para a esquerda para a cauda caber na grade
  if (kind !== 'ray') g.ox += (back ? 1 : -1) * 1.6 * g.k;
  if (kind === 'ray') return ray(x);
  const cy = lerp(18, 17, st);
  const rx = kind === 'dolphin' ? lerp(9, 11, st) : lerp(8, 10, st);
  const ry = kind === 'piranha' ? lerp(7, 8.5, st) : kind === 'dolphin' ? lerp(5.5, 6.5, st) : lerp(6.5, 7.5, st);
  const fin = c.sec;
  // cauda
  g.group();
  const tx = 16 + rx - 1;
  if (kind === 'dolphin') { g.poly([[tx - 2, cy - 1], [tx + 5, cy - 6], [tx + 3, cy], [tx + 5, cy + 5], [tx - 2, cy + 2]], fin); }
  else {
    const fl = p.fins === 'crown' ? 1.2 : p.fins === 'long' ? 1.15 : 1;
    g.poly([[tx - 2, cy - 1.5], [tx + 6 * fl, cy - 6 * fl], [tx + 4.5 * fl, cy], [tx + 6 * fl, cy + 6 * fl], [tx - 2, cy + 1.5]], fin);
    g.line(tx + 1, cy, tx + 5 * fl, cy - 4.5 * fl, fin, 1); g.line(tx + 1, cy, tx + 5 * fl, cy + 4.5 * fl, fin, 3);
  }
  // barbatana dorsal
  g.group();
  if (kind === 'dolphin') g.poly([[15, cy - ry + 1], [19, cy - ry - 4 - st], [21, cy - ry + 1.5]], fin);
  else if (p.fins === 'crown') { for (let i = 0; i < 4; i++) g.tri(12 + i * 3, cy - ry + 1.5, 13.5 + i * 3, cy - ry - 5 + Math.abs(i - 1.5), 15 + i * 3, cy - ry + 1.5, i % 2 ? c.acc : fin, { group: g.curGroup }); }
  else if (kind === 'piranha') { g.poly([[14, cy - ry + 1], [19, cy - ry - 3], [21, cy - ry + 2]], fin); }
  else { g.poly([[12, cy - ry + 1.5], [16, cy - ry - 3 - st * 2], [21, cy - ry - 1 - st], [21, cy - ry + 2]], fin); g.line(14, cy - ry + 1, 17, cy - ry - 2, fin, 1); }
  // barbatana de baixo
  g.group(); g.poly([[15, cy + ry - 1], [17.5, cy + ry + 2.5 + st], [20, cy + ry - 1]], fin);
  // corpo
  g.group();
  if (kind === 'piranha') g.ellipse(16, cy, rx, ry, c.main, { rot: 0.12 });
  else g.ellipse(16, cy, rx, ry, c.main);
  if (kind === 'dolphin') { g.group(); g.ellipse(16 - rx + 0.5, cy + 1.2, 3, 1.8, c.main); }
  // barriga
  if (kind === 'piranha') g.ellipse(14, cy + ry * 0.55, rx * 0.8, ry * 0.55, c.acc, { paint: true });
  else g.ellipse(15, cy + ry * 0.5, rx * 0.75, ry * 0.5, c.belly, { paint: true });
  // escamas e listras
  if (kind === 'fish') { for (let i = 0; i < 3; i++) g.line(17 + i * 2.4, cy - ry * 0.6, 17 + i * 2.4, cy + ry * 0.3, c.main, 3); }
  if (kind === 'piranha') for (let i = 0; i < 4; i++) g.ellipse(17 + (i % 2) * 2, cy - 3 + i * 1.4, 0.6, 0.5, c.sec, { paint: true, tone: 2 });
  // guelra
  if (kind !== 'dolphin') g.line(11.5, cy - ry * 0.45, 11.2, cy + ry * 0.4, c.main, 4);
  // nadadeira peitoral
  g.group(); g.ellipse(14, cy + ry * 0.3, 2.6, 1.6, fin, { rot: -0.5 });
  if (p.fins === 'frill' || p.fins === 'long' || p.fins === 'crown') { g.group(); g.poly([[12.5, cy - ry * 0.92], [10.5, cy - ry - 2.5 - st * 2], [13.5, cy - ry - 1.6 - st], [15.5, cy - ry * 0.98]], c.acc); }
  if (back) return;
  // olho e boca
  sideEye(x, 10.6, cy - ry * 0.35);
  const mx = 16 - rx + 1.2;
  if (kind === 'piranha') {
    const gx0 = g.gx(mx), gy0 = g.gy(cy + ry * 0.25);
    for (let i = 0; i < 4; i++) { g.solid(gx0 + i, gy0, '#5a1830'); g.solid(gx0 + i, gy0 - 1 + (i % 2), '#ffffff'); }
  } else if (kind === 'dolphin') { const gx0 = g.gx(mx - 1.5), gy0 = g.gy(cy + 2); g.solid(gx0, gy0, '#5a1830'); g.solid(gx0 + 1, gy0, '#5a1830'); g.solid(gx0 + 2, gy0 - 1, '#5a1830'); }
  else { const gx0 = g.gx(mx), gy0 = g.gy(cy + ry * 0.2); g.solid(gx0, gy0, '#5a1830'); g.solid(gx0 + 1, gy0 + 1, '#5a1830'); }
  if (g.k >= 0.6) blush(g, g.gx(11.2), g.gy(cy + ry * 0.2), 2);
}

function ray(x: Ctx) {
  const { g, c, back, st } = x;
  const cy = 18, span = lerp(11, 15, st);
  // cauda fina
  g.group(); g.chain([[16, cy + 3, 1], [17, cy + 8, 0.6], [19.5, 29, 0.4]], c.sec);
  // corpo-losango com asas
  g.group();
  g.poly([[16, cy - 7 - st], [16 + span, cy - 1 - st * 2], [16 + span * 0.7, cy + 1.5], [16, cy + 5.5], [16 - span * 0.7, cy + 1.5], [16 - span, cy - 1 - st * 2]], back ? c.sec : c.main);
  if (!back) { g.ellipse(16, cy + 1, 4, 3.4, c.belly, { paint: true }); sym((s) => g.line(sx(s, 4), cy - 2, sx(s, span - 2), cy - 1 - st * 2, c.acc, 1)); }
  else { sym((s) => { g.ellipse(sx(s, span * 0.45), cy - 1, 1.6, 1.2, c.acc, { paint: true, tone: 1 }); }); g.line(16, cy - 6, 16, cy + 4, c.sec, 4); }
  // chifrinhos cefálicos
  sym((s) => { g.group(); g.ellipse(sx(s, 2.6), cy - 6 - st, 1.1, 2.2, c.main, { rot: s * 0.4 }); });
  if (back) return;
  face(x, cy - 3, 4, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'smile', mouthY: cy + 1.5 });
}

// ---------------------------------------------------------------- sapo e axolote
export function frog(x: Ctx) {
  const { g, c, back, st, p } = x;
  const axo = !!p.axolotl;
  const by = lerp(22, 21, st), rx = lerp(7.4, 9.4, st), ry = lerp(5.8, 7, st);
  // patas de trás dobradas
  sym((s) => { g.group(); g.ellipse(sx(s, rx * 0.85), by + ry * 0.55, 3.4, 2.6, c.main); g.group(); g.ellipse(sx(s, rx + 0.8), 29, 2.4, 1.1, c.main); });
  if (axo) { g.group(); g.chain([[19, by + 2, 2.4], [24, by + 1, 1.8], [27, by - 2, 1.2]], c.main); g.ellipse(25, by - 0.5, 2.6, 1.4, c.sec, { paint: true, rot: -0.4 }); }
  // corpo
  g.group();
  g.ellipse(16, by, rx, ry, c.main);
  if (!back) g.ellipse(16, by + ry * 0.35, rx * 0.65, ry * 0.55, c.belly, { paint: true });
  if (!axo) { // manchas venenosas
    for (const [u, v] of [[-0.6, -0.3], [0.55, -0.45], [-0.1, -0.7], [0.75, 0.2], [-0.8, 0.25]]) g.ellipse(16 + u * rx, by + v * ry, 1.1, 0.9, c.sec, { paint: true, tone: back ? 2 : 3 });
  }
  // patas da frente
  if (!back) sym((s) => { g.group(); g.ellipse(sx(s, 3.2), 29, 1.8, 1.1, c.main); });
  // cabeça larga
  const hy = by - ry - lerp(2, 1, st);
  if (axo) sym((s) => { for (let i = 0; i < 3; i++) { g.group(); g.capsule(sx(s, 5.5), hy + 1 + i * 0.4, 0.8, sx(s, 9.5 + st), hy - 3 + i * 2.6, 0.7, c.sec); } });
  g.group();
  g.ellipse(16, hy + 1, rx * 0.95, ry * 0.75, c.main, { group: axo ? undefined : g.curGroup });
  if (!axo) sym((s) => g.ellipse(sx(s, rx * 0.5), hy - ry * 0.45, 2.6, 2.4, c.main, { group: g.curGroup }));
  if (back) return;
  if (axo) {
    face(x, hy - 0.6, rx * 0.7, { kind: 'cute', mouth: 'smile', mouthY: hy + 2.8 });
  } else {
    const k = eyeKind(x, st >= 1 ? 'fierce' : 'cute');
    const gx0 = g.X(16 - rx * 0.5), gx1 = g.X(16 + rx * 0.5);
    eye(g, Math.round(gx0) - 2, Math.round(g.Y(hy - ry * 0.65)), k, x.iris, false, c.main);
    eye(g, Math.round(gx1) - 1, Math.round(g.Y(hy - ry * 0.65)), k, x.iris, true, c.main);
    const yy = g.gy(hy + 2.4);
    for (let i = -3; i <= 3; i++) g.solid(g.gx(16) + i, yy + (Math.abs(i) === 3 ? -1 : 0), '#5a1830');
    if (g.k >= 0.6) { blush(g, g.gx(16 - rx * 0.75), yy - 1, 2); blush(g, g.gx(16 + rx * 0.75) - 1, yy - 1, 2); }
  }
}

// ---------------------------------------------------------------- caranguejo-ermitão com concha de castelo
export function crab(x: Ctx) {
  const { g, c, back, st } = x;
  const by = 22;
  const shellR = mkRamp('#e7d3a8');
  // concha-castelo atrás
  g.group();
  const sw = lerp(5.5, 7.5, st), sh = lerp(8.5, 12, st);
  g.poly([[16 - sw, by + 2], [16 - sw, by - sh + 3], [16 - sw + 2, by - sh + 3], [16 - sw + 2, by - sh + 1], [16 - 1.5, by - sh + 1], [16 - 1.5, by - sh - 1.5], [16 + 1.5, by - sh - 1.5], [16 + 1.5, by - sh + 1], [16 + sw - 2, by - sh + 1], [16 + sw - 2, by - sh + 3], [16 + sw, by - sh + 3], [16 + sw, by + 2]], shellR);
  for (let i = 0; i < 3; i++) g.line(16 - sw + 1, by - sh + 6 + i * 3, 16 + sw - 1, by - sh + 6 + i * 3, shellR, 3);
  if (!back) g.poly([[15, by - sh + 5], [17, by - sh + 5], [17, by - sh + 8], [15, by - sh + 8]], mkRamp('#3b2a20'), { paint: true });
  if (st >= 0.5) { g.group(); g.poly([[16, by - sh - 1.5], [16, by - sh - 5], [19, by - sh - 4], [16, by - sh - 3]], mkRamp('#ef4444')); }
  if (st >= 1) { flame(x, 16 - sw + 1, by - sh + 1, 1.6); flame(x, 16 + sw - 1, by - sh + 1, 1.6); }
  // patinhas
  sym((s) => { for (let i = 0; i < 3; i++) { g.group(); g.capsule(sx(s, 4 + i * 1.5), by + 2, 0.9, sx(s, 6.5 + i * 2.2), 29, 0.6, c.main); } });
  // corpo
  g.group(); g.ellipse(16, by + 2.5, lerp(7, 8.5, st), lerp(5, 5.8, st), c.main);
  if (!back) g.ellipse(16, by + 3.5, 4, 2.4, c.acc, { paint: true });
  // pinças
  sym((s) => {
    g.group();
    g.capsule(sx(s, 5), by + 2, 1.2, sx(s, 9 + st), by + 0.5, 1.1, c.main);
    const px = sx(s, 10.5 + st * 1.2), py = by - 1.5;
    const pr = lerp(3.4, 4.6, st);
    g.group(); g.ellipse(px, py, pr, pr * 0.85, c.main);
    g.tri(px - s * 0.2, py - 0.4, px + s * pr * 1.1, py - pr * 1.0, px + s * pr * 0.2, py - pr * 0.1, c.main, { part: undefined, group: g.curGroup });
    g.line(px, py - 0.5, px + s * pr * 0.9, py - 0.8, c.main, 4);
  });
  if (back) return;
  // olhos em pedúnculos
  sym((s) => { g.group(); g.capsule(sx(s, 2), by - 1, 0.5, sx(s, 2.6), by - 4, 0.5, c.main); });
  const k = eyeKind(x, st >= 1 ? 'fierce' : 'cute');
  eye(g, Math.round(g.X(13.4)) - 2, Math.round(g.Y(by - 6.5)), k, x.iris, false, c.main);
  eye(g, Math.round(g.X(18.6)) - 1, Math.round(g.Y(by - 6.5)), k, x.iris, true, c.main);
  if (g.k >= 0.6) mouth(g, 16, by + 1.5, st >= 1 ? 'grin' : 'smile');
}

// ---------------------------------------------------------------- morsa de gelo
export function seal(x: Ctx) {
  const { g, c, back, st } = x;
  const by = lerp(20, 19, st), rx = lerp(7.5, 9.5, st), ry = lerp(8, 9.5, st);
  // nadadeiras de trás
  sym((s) => { g.group(); g.ellipse(sx(s, 5), 28.8, 3.4, 1.5, c.sec, { rot: s * 0.3 }); });
  g.group(); g.ellipse(16, by + 2, rx, ry, c.main);
  if (!back) g.ellipse(16, by + 4, rx * 0.6, ry * 0.6, c.acc, { paint: true });
  if (st >= 0.5) { g.group(); g.poly([[16 - rx * 0.6, by - ry + 4], [16 - 2, by - ry - 1], [16 + 1, by - ry + 2], [16 + 3, by - ry - 2], [16 + rx * 0.6, by - ry + 4]], mkRamp('#e0f2fe'), { lines: true }); }
  sym((s) => { g.group(); g.ellipse(sx(s, rx - 0.6), by + 5, 2, 3.6, c.sec, { rot: -s * 0.5 }); });
  if (back) { g.ellipse(16, by - 2, 2, 3, c.main, { paint: true, tone: 3 }); return; }
  face(x, by - ry * 0.45, rx * 0.55, { kind: st >= 1 ? 'fierce' : 'cute', mouth: 'none' });
  // focinho bigodudo e presas
  g.group(); sym((s) => g.ellipse(sx(s, 1.4), by - 0.6, 1.9, 1.5, c.belly, { group: g.curGroup }));
  g.solid(g.gx(16) - 1, g.gy(by - 2), '#2a1830'); g.solid(g.gx(16), g.gy(by - 2), '#2a1830');
  sym((s) => { g.group(); g.capsule(sx(s, 1.2), by + 0.4, 0.6, sx(s, 1.4), by + 2.5 + st * 2.5, 0.45, mkRamp('#f8fafc'), { lines: false }); });
  if (g.k >= 0.8) sym((s) => { g.solid(g.gx(sx(s, 2.2)), g.gy(by - 1), '#3a2a40'); g.solid(g.gx(sx(s, 3)), g.gy(by - 1.4), '#3a2a40'); });
}

// ---------------------------------------------------------------- serpentes (cipó, cobra azul, boitatá, iara)
export function serpent(x: Ctx) {
  const { g, c, back, st, p } = x;
  const kind = p.kind as string;
  const z = lerp(0.93, 1.05, st);
  const thick = (kind === 'vine' ? 2 : 2.6) * z + (p.legend ? 0.6 : 0);
  // corpo em espiral: anel de baixo e pescoço em S
  const coil: [number, number, number][] = [];
  const cx = 16, cy = 25.5;
  for (let i = 0; i <= 14; i++) { const a = Math.PI * 0.9 - i / 14 * Math.PI * 2.0; coil.push([cx + Math.cos(a) * 7.5 * z, cy + Math.sin(a) * 3 * z, thick * (1 - i * 0.012)]); }
  const neck: [number, number, number][] = [[cx + 6 * z, cy - 1, thick], [cx + 6.5 * z, cy - 6 * z, thick * 0.95], [cx + 3 * z, cy - 11 * z, thick * 0.9], [cx, cy - 14 * z, thick * 0.9]];
  const tailPts: [number, number, number][] = [[cx - 7.5 * z, cy + 0.6, thick * 0.9], [cx - 10 * z, cy - 1.5, thick * 0.6], [cx - 11.5 * z, cy - 4, thick * 0.35]];
  const bodyR = kind === 'firesnake' ? c.main : c.main;
  if (kind === 'iara') {
    // cauda de peixe com barbatana em leque
    g.group(); g.chain([[cx + 2, 19, 3.6], [cx + 5, 24, 3], [cx + 1, 27.5, 2.4], [cx - 5, 27.5, 1.6]], c.main);
    g.group(); g.poly([[cx - 5, 27.5], [cx - 10, 23], [cx - 9, 27.5], [cx - 10, 31], [cx - 5, 28.5]], c.sec);
    for (let i = 0; i < 4; i++) g.ellipse(cx + 3 - i * 1.6, 21.5 + i * 1.6, 1, 0.7, c.sec, { paint: true, tone: 1 });
    // tronco e cabelo de algas
    g.group(); g.chain([[cx + 1, 9, 3.4], [cx - 2, 3, 3], [cx - 5, 6, 2.6], [cx - 6, 13, 2.2], [cx - 5, 18, 1.6]], mkRamp('#166534'));
    g.group(); g.ellipse(cx + 1.5, 15, 4.4, 4.6, c.main);
    if (!back) g.ellipse(cx + 1.5, 16, 2.8, 3, c.acc, { paint: true });
    sym((s) => { g.group(); g.capsule(sx(s, 4) + 1.5, 13, 1.2, sx(s, 7) + 1.5, 18, 1, c.main); });
    g.group(); g.ellipse(cx + 1, 6.5, 4.6, 4.4, c.main);
    g.ellipse(cx + 1, back ? 6.5 : 4, 4.8, back ? 4.6 : 2.2, mkRamp('#166534'), { paint: true });
    g.group(); for (let i = 0; i < 3; i++) g.ellipse(cx - 2 + i * 3, 2.4, 1, 1, mkRamp('#fde68a'), { group: g.curGroup });
    if (back) return;
    face(x, 6, 3.6, { kind: 'fierce', mouth: 'smile', mouthY: 9.4, cx: cx + 1 });
    return;
  }
  // cauda e espiral
  g.group();
  if (kind === 'firesnake') { for (let i = 0; i < 3; i++) flame(x, cx - (8 + i * 1.6) * z, cy - 3 - i * 2.4, 2.2 * z, mkRamp(x.c.acc[2])); for (let i = 0; i < 2; i++) flame(x, cx + (8.5 + i) * z, cy - 4 - i * 4 * z, 2 * z, mkRamp(x.c.acc[2])); }
  g.chain(tailPts, bodyR);
  g.group(); g.chain(coil.slice(0, 8), bodyR);
  g.group(); g.chain(coil.slice(7), bodyR);
  // faixas da barriga / escamas
  if (!back) for (let i = 1; i < coil.length; i += 2) { const [px, py] = coil[i]; g.ellipse(px, py + thick * 0.35, thick * 0.6, thick * 0.35, c.belly, { paint: true }); }
  else for (let i = 1; i < coil.length; i += 2) { const [px, py] = coil[i]; g.ellipse(px, py - thick * 0.3, thick * 0.5, thick * 0.3, c.sec, { paint: true }); }
  g.group(); g.chain(neck, bodyR);
  if (!back) for (let i = 0; i < 3; i++) g.ellipse(cx + (5 - i * 2) * z, cy - (3 + i * 3.5) * z, thick * 0.55, thick * 0.4, c.belly, { paint: true });
  if (kind === 'vine') {
    // folhinhas ao longo do cipó
    for (let i = 2; i < coil.length; i += 4) { g.group(); leafShape(x, coil[i][0], coil[i][1] - thick - 1, 1.8, 1, (i % 8) - 0.5, c.acc[2] ? mkRamp('#86efac') : c.acc); }
  }
  // cabeça
  const hx = cx - 0.5, hy = cy - 15.5 * z;
  const hr = lerp(4.6, 5.6, st) + (p.legend ? 0.8 : 0);
  if (kind === 'vine') { g.group(); sym((s) => leafShape(x, hx + s * hr * 0.9, hy - hr * 0.6, 2.6, 1.3, s * 0.9, mkRamp('#86efac'))); g.group(); flowerBud(x, hx, hy - hr * 1.0, c.acc); }
  if (kind === 'snake' && (p.horns || st >= 1)) sym((s) => { g.group(); g.poly([[hx + s * hr * 0.3, hy - hr * 0.6], [hx + s * hr * 0.9, hy - hr * 1.6], [hx + s * hr * 0.8, hy - hr * 0.4]], c.acc); });
  if (kind === 'snake') sym((s) => { g.group(); g.poly([[hx + s * hr * 0.8, hy], [hx + s * (hr + 2.4), hy - 1.5], [hx + s * hr * 0.9, hy + 1.5]], c.acc); });
  if (kind === 'firesnake') { flame(x, hx, hy - hr * 0.8, hr * 0.7, mkRamp(x.c.acc[2])); }
  g.group();
  g.ellipse(hx, hy, hr * 1.12, hr * 0.92, bodyR);
  if (back) return;
  g.ellipse(hx, hy + hr * 0.42, hr * 0.7, hr * 0.38, c.belly, { paint: true });
  const ek = kind === 'firesnake' ? 'glow' : undefined;
  face(x, hy - hr * 0.3, hr * 0.62, { kind: ek ?? (st >= 1 ? 'fierce' : 'cute'), mouth: 'none', cx: hx, blush: kind !== 'firesnake' });
  if (g.k >= 0.6) {
    const gx0 = g.gx(hx), gy0 = g.gy(hy + hr * 0.45);
    for (let i = -2; i <= 2; i++) g.solid(gx0 + i, gy0 + (Math.abs(i) === 2 ? -1 : 0), '#5a1830');
    if (kind !== 'vine') { g.solid(gx0, gy0 + 1, '#ef4444'); g.solid(gx0 - 1, gy0 + 2, '#ef4444'); g.solid(gx0 + 1, gy0 + 2, '#ef4444'); }
  }
}

function flowerBud(x: Ctx, cx: number, cy: number, r: Ramp) {
  const { g } = x;
  for (let i = 0; i < 5; i++) { const a = Math.PI * 2 * i / 5 - Math.PI / 2; g.ellipse(cx + Math.cos(a) * 1.4, cy + Math.sin(a) * 1.4, 1.1, 1.1, r, { group: g.curGroup }); }
  g.ellipse(cx, cy, 0.8, 0.8, mkRamp('#fde047'), { group: g.curGroup });
}

// ---------------------------------------------------------------- jabuti-dragão de pedra
export function tortoise(x: Ctx) {
  const { g, c, back, st } = x;
  const by = lerp(20.5, 19.5, st), rx = lerp(8.5, 11, st), ry = lerp(6.8, 7.8, st);
  const rock = c.sec;
  // patas grossas
  sym((s) => { g.group(); g.capsule(sx(s, rx * 0.7), by + 2, 2.3, sx(s, rx * 0.75), 28.6, 2.1, c.main); g.ellipse(sx(s, rx * 0.75), 29, 2.4, 1.1, c.main, { group: g.curGroup }); });
  // casco de pedra (com montanha nas costas na forma final)
  g.group();
  if (st >= 0.5) {
    g.poly([[16 - rx * 0.7, by - ry + 2], [16 - rx * 0.25, by - ry - 5 - st * 5], [16, by - ry - 3 - st * 3], [16 + rx * 0.3, by - ry - 7 - st * 6], [16 + rx * 0.75, by - ry + 2]], mkRamp('#a8a29e'));
    g.poly([[16 + rx * 0.3 - 1.6, by - ry - 4 - st * 6], [16 + rx * 0.3, by - ry - 7 - st * 6], [16 + rx * 0.3 + 1.6, by - ry - 4 - st * 6]], mkRamp('#f8fafc'), { paint: true });
    if (st >= 1) g.ellipse(16 - rx * 0.3, by - ry - 2, 2, 1.4, mkRamp('#4ade80'), { paint: true });
  }
  g.group();
  g.ellipse(16, by, rx, ry, rock);
  // placas hexagonais
  for (const [u, v] of [[0, -0.35], [-0.5, -0.1], [0.5, -0.1], [-0.25, 0.4], [0.25, 0.4]]) {
    g.ellipse(16 + u * rx, by + v * ry, rx * 0.22, ry * 0.25, rock, { paint: true, tone: 1 });
    g.ellipse(16 + u * rx + 0.4, by + v * ry + 0.4, rx * 0.12, ry * 0.12, c.acc, { paint: true, tone: 2 });
  }
  g.ellipse(16, by + ry * 0.8, rx * 0.95, ry * 0.3, mkRamp('#78716c'), { paint: true, tone: 3 });
  if (back) { g.group(); g.chain([[16, by + ry - 1, 1.4], [18, 29, 0.8]], c.main); return; }
  // cabeça de dragão
  const hy = by + ry * 0.62, hr = lerp(4.4, 5.6, st);
  g.group();
  if (st >= 0.5) sym((s) => { g.group(); g.poly([[sx(s, hr * 0.4), hy - hr * 0.6], [sx(s, hr * 1.1), hy - hr * 1.3], [sx(s, hr * 0.9), hy - hr * 0.2]], c.acc); });
  g.group(); g.ellipse(16, hy + 2, hr, hr * 0.85, c.main);
  g.ellipse(16, hy + 2 + hr * 0.45, hr * 0.62, hr * 0.32, c.belly, { paint: true });
  face(x, hy + 1.2, hr * 0.62, { kind: st >= 1 ? 'fierce' : 'cute', mouth: st >= 1 ? 'fang' : 'smile', mouthY: hy + 2 + hr * 0.5 });
}
