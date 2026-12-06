// Dragões e répteis: dragãozinho sentado, dragão em pé (quadrúpede),
// dragão bípede, lagartixa e jacaré.
import { Ramp, mkRamp } from './core';
import { Ctx, sym, sx, face, eyeKind } from './kit';
import { eye } from './core';
import { wing } from './birds';
import { leafShape } from './mammals';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function batWing(x: Ctx, s: number, ax: number, ay: number, span: number, r: Ramp) {
  const { g } = x;
  g.group();
  const ox = sx(s, ax);
  const pts: [number, number][] = [[ox, ay + 2], [ox + s * span * 0.35, ay - span * 0.75], [ox + s * span, ay - span * 0.55], [ox + s * span * 0.9, ay - span * 0.1], [ox + s * span * 0.7, ay - span * 0.18], [ox + s * span * 0.55, ay + span * 0.1], [ox + s * span * 0.32, ay - 0.2], [ox + s * span * 0.2, ay + 2.5]];
  g.poly(pts, r);
  g.line(ox, ay + 1, ox + s * span * 0.35, ay - span * 0.72, r, 1);
  g.line(ox + s * span * 0.35, ay - span * 0.7, ox + s * span * 0.7, ay - span * 0.18, r, 4);
  g.line(ox + s * span * 0.35, ay - span * 0.7, ox + s * span * 0.32, ay - 0.4, r, 4);
}

function insectWing(x: Ctx, s: number, ax: number, ay: number, len: number, r: Ramp) {
  const { g } = x;
  g.group(); g.ellipse(sx(s, ax + len * 0.45), ay - len * 0.35, len * 0.62, len * 0.26, r, { rot: -s * 0.6, shade: 'flat', tone: 0 });
  g.group(); g.ellipse(sx(s, ax + len * 0.38), ay + len * 0.1, len * 0.48, len * 0.2, r, { rot: -s * 0.15, shade: 'flat', tone: 1 });
}

function horns(x: Ctx, kind: string, hy: number, hr: number) {
  const { g, c } = x;
  if (kind === 'none') return;
  sym((s) => {
    g.group();
    if (kind === 'nub') g.ellipse(sx(s, hr * 0.5), hy - hr * 0.85, 1.2, 1.5, c.horn);
    else if (kind === 'curve') g.chain([[sx(s, hr * 0.45), hy - hr * 0.7, 1.4], [sx(s, hr * 0.85), hy - hr * 1.25, 1], [sx(s, hr * 1.3), hy - hr * 1.45, 0.5]], c.horn);
    else if (kind === 'bolt') g.poly([[sx(s, hr * 0.4), hy - hr * 0.7], [sx(s, hr * 0.85), hy - hr * 1.5], [sx(s, hr * 0.75), hy - hr * 1.05], [sx(s, hr * 1.25), hy - hr * 1.3], [sx(s, hr * 0.8), hy - hr * 0.55]], c.sec);
  });
}

function dragonHead(x: Ctx, hy: number, hr: number, opt: { snoutLen?: number } = {}) {
  const { g, c, back, st, p } = x;
  horns(x, p.horns ?? 'nub', hy, hr);
  // orelhas-barbatana
  sym((s) => { g.group(); g.poly([[sx(s, hr * 0.75), hy - hr * 0.1], [sx(s, hr * 1.45), hy - hr * 0.55], [sx(s, hr * 0.95), hy + hr * 0.35]], c.sec); });
  g.group();
  g.ellipse(16, hy, hr, hr * 0.88, c.main);
  if (back) { for (let i = 0; i < 3; i++) { g.group(); g.tri(15, hy + hr * 0.4 + i * 2.4, 16, hy + hr * 0.1 + i * 2.4 - 1.4, 17, hy + hr * 0.4 + i * 2.4, c.sec); } return; }
  // focinho arredondado com narinas
  const sl = opt.snoutLen ?? 0;
  g.group(); g.ellipse(16, hy + hr * 0.42 + sl * 0.3, hr * 0.55, hr * 0.38 + sl * 0.2, c.main);
  g.ellipse(16, hy + hr * 0.5 + sl * 0.3, hr * 0.45, hr * 0.26 + sl * 0.15, c.belly, { paint: true });
  const ny = g.gy(hy + hr * 0.3 + sl * 0.2);
  g.solid(g.gx(16) - 2, ny, '#2a1830'); g.solid(g.gx(16) + 1, ny, '#2a1830');
  face(x, hy - hr * 0.3, hr * 0.68, { kind: st >= 1 ? 'fierce' : 'cute', mouth: st >= 0.5 ? 'fang' : 'smile', mouthY: hy + hr * 0.62 + sl * 0.35 });
}

function dragonTail(x: Ctx, bx: number, by: number, z: number, front: boolean) {
  const { g, c } = x;
  g.group();
  const pts: [number, number, number][] = [[bx, by, 2.2 * z], [bx + 4 * z, by + 1 * z, 1.8 * z], [bx + 7.5 * z, by - 1.5 * z, 1.3 * z], [bx + 9 * z, by - 5 * z, 0.8 * z]];
  g.chain(pts, c.main);
  // ponta em seta e espinhos
  g.group(); g.poly([[bx + 9 * z, by - 4 * z], [bx + 10.5 * z, by - 8.5 * z], [bx + 11.5 * z, by - 4 * z]], c.sec);
  if (!front) for (let i = 1; i < 3; i++) g.ellipse(pts[i][0], pts[i][1] + pts[i][2] * 0.4, pts[i][2] * 0.6, pts[i][2] * 0.35, c.belly, { paint: true });
}

// p.pose: sit|stand|biped|lizard|croc ; p.wings: bat|insect|stub|none ; p.horns ; p.leaves ; p.neck ; p.frill
export function dragon(x: Ctx) {
  const { p } = x;
  const pose = p.pose ?? 'sit';
  if (pose === 'croc') return croc(x);
  if (pose === 'lizard') return lizard(x);
  const { g, c, back, st } = x;
  const biped = pose === 'biped';
  const stand = pose === 'stand';
  const wingKind = p.wings ?? 'bat';
  const hr = biped ? lerp(6.8, 6, st) : lerp(7.6, 6.6, st);
  const bodyY = stand ? 20.5 : biped ? lerp(21, 19.5, st) : lerp(23, 22, st);
  const brx = stand ? 9 : biped ? lerp(5.6, 7, st) : lerp(6.6, 7.6, st);
  const bry = stand ? 6.2 : biped ? lerp(5.6, 6.8, st) : lerp(5.8, 6.6, st);
  const hy = stand ? 10.5 : biped ? lerp(10, 8.5, st) : lerp(12.5, 11, st);
  const z = lerp(0.85, 1.1, st);

  if (!back) dragonTail(x, 20, bodyY + 3, z, false);
  // asas atrás
  const wy = bodyY - bry * 0.6;
  if (wingKind === 'bat') sym((s) => batWing(x, s, brx * 0.45, wy, lerp(9, 15, st), c.sec));
  else if (wingKind === 'stub') sym((s) => batWing(x, s, brx * 0.45, wy, 6, c.sec));
  else if (wingKind === 'insect') sym((s) => insectWing(x, s, brx * 0.4, wy, lerp(10, 14, st), mkRamp('#c7f9ff')));
  if (p.leaves) sym((s) => { g.group(); leafShape(x, sx(s, brx + 1.5), wy - 2, 4, 2, s * 0.9, mkRamp('#4ade80')); });
  // pernas
  if (stand) {
    sym((s) => { g.group(); g.capsule(sx(s, 7.5), bodyY, 2.8, sx(s, 8), 28.6, 2.2, c.main); g.ellipse(sx(s, 8), 28.9, 2.4, 1.3, c.main, { group: g.curGroup }); });
  } else {
    sym((s) => { g.group(); g.ellipse(sx(s, brx * 0.82), bodyY + bry * 0.55, 3.2, 3, c.main); g.group(); g.ellipse(sx(s, brx * 0.9), 28.9, 2.6, 1.3, c.main); clawTips(x, sx(s, brx * 0.9), 29.6); });
  }
  // corpo com placas na barriga
  g.group();
  g.ellipse(16, bodyY, brx, bry, c.main);
  if (!back) {
    g.ellipse(16, bodyY + bry * 0.25, brx * 0.55, bry * 0.72, c.belly, { paint: true });
    for (let i = -1; i <= 2; i++) g.line(16 - brx * 0.4, bodyY + i * 2, 16 + brx * 0.4, bodyY + i * 2, c.belly, 3);
  } else {
    for (let i = 0; i < 3; i++) { g.group(); g.tri(14.8, bodyY - bry + 2 + i * 3, 16, bodyY - bry + i * 3, 17.2, bodyY - bry + 2 + i * 3, c.sec); }
    dragonTail(x, 17, bodyY + 3.5, z, true);
  }
  if (stand) sym((s) => { g.group(); g.capsule(sx(s, 4), bodyY + 2, 2.6, sx(s, 4.2), 28.8, 2.2, c.main); g.ellipse(sx(s, 4.2), 29, 2.5, 1.3, c.main, { group: g.curGroup }); clawTips(x, sx(s, 4.2), 29.8); });
  // braços
  if (biped || pose === 'sit') sym((s) => { g.group(); g.capsule(sx(s, brx - 1), bodyY - bry * 0.3, 1.6, sx(s, brx * 0.55), bodyY + 1.5, 1.3, c.main); });
  // pescoço longo do dragão nobre
  if (p.neck && st >= 0.5) { g.group(); g.capsule(16, bodyY - bry + 1, 3.2, 16, hy + 3, 2.6, c.main); if (!back) g.capsule(16, bodyY - bry + 1, 1.8, 16, hy + 4, 1.4, c.belly, { paint: true }); }
  dragonHead(x, hy, hr, { snoutLen: st });
  if (p.frill && !back) void 0;
}

function clawTips(x: Ctx, cx: number, cy: number) {
  const { g, c } = x;
  for (const d of [-1.2, 0, 1.2]) { const gx0 = g.gx(cx + d), gy0 = g.gy(cy); if (g.filled(gx0, gy0 - 1)) g.dot(gx0, gy0 - 1, c.horn, 1, true); }
}

function lizard(x: Ctx) {
  const { g, c, back, st, p } = x;
  const by = lerp(23.5, 22.5, st), rx = lerp(5.6, 7, st), ry = lerp(4.6, 5.4, st);
  // rabo comprido enrolando para cima, bem visível do lado
  g.group(); g.chain([[19, by + 2, 2.2], [24, by + 3.4, 1.9], [28, by + 0.5, 1.5], [28.6, by - 4, 1.2], [26.2, by - 6.6, 0.9], [24.4, by - 5, 0.7]], c.main);
  for (let i = 0; i < 4; i++) g.ellipse(22 + i * 2.2, by + 3 - i * 1.6, 0.9, 0.7, c.sec, { paint: true });
  if (p.frill) { g.group(); for (let i = 0; i < 7; i++) { const a = Math.PI * (1.0 + i / 6); g.tri(16 + Math.cos(a - 0.22) * 4, by - ry - 5 + Math.sin(a - 0.22) * 4, 16 + Math.cos(a) * 10, by - ry - 5 + Math.sin(a) * 8.6, 16 + Math.cos(a + 0.22) * 4, by - ry - 5 + Math.sin(a + 0.22) * 4, i % 2 ? c.acc : c.sec, { group: g.curGroup }); } }
  // patas abertas com dedos redondos (lagartixa)
  sym((s) => {
    g.group(); g.chain([[sx(s, rx * 0.5), by - 1, 1.5], [sx(s, rx + 2.6), by + 1, 1.2], [sx(s, rx + 3.4), by + 4.4, 1]], c.main);
    g.group(); for (const [dx, dy] of [[-1.4, 0.4], [0, 1], [1.4, 0.4]]) g.ellipse(sx(s, rx + 3.4) + dx, 29 + dy * 0.3 - 0.4, 0.95, 0.85, c.main, { group: g.curGroup });
  });
  g.group(); g.ellipse(16, by, rx, ry, c.main);
  if (!back) g.ellipse(16, by + ry * 0.4, rx * 0.6, ry * 0.45, c.belly, { paint: true });
  // raio nas costas
  g.line(16, by - ry + 1, 14.6, by - 1, c.acc, 1); g.line(14.6, by - 1, 17, by - 0.5, c.acc, 1); g.line(17, by - 0.5, 15.6, by + 2, c.acc, 1);
  // pescoço fino e cabeça triangular arredondada
  const hy = by - ry - 3.6, hr = lerp(5.6, 6.4, st);
  g.group();
  g.ellipse(16, hy, hr, hr * 0.7, c.main);
  g.ellipse(16, hy + hr * 0.42, hr * 0.62, hr * 0.42, c.main, { group: g.curGroup });
  // olhos esbugalhados nas laterais (de lagartixa)
  sym((s) => { g.group(); g.ellipse(sx(s, hr * 0.62), hy - hr * 0.45, 2.4, 2.3, c.main); });
  if (back) { g.line(16, hy - 2, 16, hy + 2, c.sec, 3); return; }
  g.ellipse(16, hy + hr * 0.5, hr * 0.45, hr * 0.26, c.belly, { paint: true });
  face(x, hy - hr * 0.62, hr * 0.62, { kind: st >= 1 ? 'fierce' : 'round', mouth: 'smile', mouthY: hy + hr * 0.5, blush: true });
}

/** Jacaré de perfil, olhando para a esquerda (focinho comprido é a marca dele). */
function croc(x: Ctx) {
  const { g, c, back, st } = x;
  if (back) g.flip = true;
  const by = 22.5, z = lerp(0.95, 1.08, st);
  // rabo serrilhado para a direita
  g.group(); g.chain([[20, by, 3.6 * z], [25, by + 0.5, 2.6 * z], [28.5, by - 2, 1.6 * z], [30, by - 5, 0.8]], c.main);
  for (let i = 0; i < 4; i++) { g.group(); g.tri(19 + i * 2.6, by - 3 * z - i * 0.3, 20.2 + i * 2.6, by - 5.6 * z - i * 0.4, 21.4 + i * 2.6, by - 2.8 * z - i * 0.4, c.sec); }
  // pata de trás (longe)
  g.group(); g.capsule(20, by + 2, 1.8, 21.5, 28.6, 1.4, c.sec); g.ellipse(22.2, 29, 1.9, 0.9, c.sec, { group: g.curGroup });
  // corpo
  g.group(); g.ellipse(15, by, 8.6 * z, 4.6 * z, c.main);
  g.ellipse(14, by + 3 * z, 7 * z, 1.8 * z, c.belly, { paint: true });
  for (let i = 0; i < 4; i++) g.ellipse(11 + i * 2.8, by - 3 * z, 1.2, 0.8, c.sec, { paint: true, tone: 1 });
  // patas da frente e de trás (perto)
  g.group(); g.capsule(11, by + 2, 1.9, 10, 28.6, 1.5, c.main); g.ellipse(9.2, 29, 2, 0.9, c.main, { group: g.curGroup });
  g.group(); g.capsule(18, by + 2.5, 2, 18.6, 28.6, 1.6, c.main); g.ellipse(18, 29, 2.1, 0.9, c.main, { group: g.curGroup });
  // cabeça: crânio + focinho longo + calombo do olho
  const hx = 7.5, hy = by - 3.2;
  g.group();
  g.ellipse(hx + 1, hy, 4.4 * z, 3.4 * z, c.main);
  g.poly([[hx + 1, hy - 2.6 * z], [hx - 7.5 * z, hy - 0.6], [hx - 8 * z, hy + 1.6], [hx + 1, hy + 3.2 * z]], c.main, { group: g.curGroup, shade: 'round' });
  g.ellipse(hx - 7.4 * z, hy - 0.2, 1.3, 1.1, c.main, { group: g.curGroup });
  g.ellipse(hx + 2, hy - 3.2 * z, 2.2, 1.9, c.main, { group: g.curGroup });
  // mandíbula clara e dentes
  g.poly([[hx + 2, hy + 1.4], [hx - 7.5 * z, hy + 1.2], [hx - 7.5 * z, hy + 2], [hx + 2, hy + 3.4 * z]], c.belly, { paint: true });
  if (back) return;
  const jy = g.gy(hy + 1.2);
  for (let gx0 = g.gx(hx - 7 * z); gx0 <= g.gx(hx + 1.5); gx0++) { g.solid(gx0, jy, '#3a1a28'); if ((gx0 & 1) === 0) g.solid(gx0, jy - 1, '#ffffff'); }
  g.solid(g.gx(hx - 7.8 * z), g.gy(hy - 0.8), '#2a1830');
  const k = st >= 1 ? 'fierce' : 'round';
  eye(g, g.gx(hx + 1), g.gy(hy - 4.4 * z), eyeKind(x, k), x.iris, false, c.main);
  blushAt(x, hx - 1, hy + 0.2);
}
function blushAt(x: Ctx, cx: number, cy: number) { const g = x.g; if (g.k >= 0.6) { g.dot(g.gx(cx), g.gy(cy), mkRamp('#ff8aa8'), 2, true); g.dot(g.gx(cx) + 1, g.gy(cy), mkRamp('#ff8aa8'), 2, true); } }
