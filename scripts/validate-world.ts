// Validador do mundo do KiboMon. Roda sem navegador: npm run validate
// Confere mapas (portas e conectividade), ginásios, puzzles de empurrar, criaturas, golpes,
// evoluções e se toda a KiboDex pode ser obtida jogando.
import { MAPS, MAP_ORDER, MAP_META, isWalkable, exitGate } from '../src/world/maps';
import { GYMS, CITIES, ELITE_FOUR, ELITE_FOUR_2, CHAMPION, CHAMPION_2, QUESTS } from '../src/data/world';
import { KIBOMONS, DEX_SIZE, STARTERS, LEGENDARIES, getKiboMon } from '../src/data/kibomons';
import { MOVES, TYPE_CHART } from '../src/data/moves';
import { GYM_PUZZLES } from '../src/world/puzzles';
import { EXTRA_WILD } from '../src/world/encounters';

let errors = 0;
const fail = (m: string) => { errors++; console.error('ERRO:', m); };
const ok = (m: string) => console.log('ok  ', m);

// ---- criaturas ----
const ids = KIBOMONS.map(k => k.id);
ids.forEach((id, i) => { if (id !== i + 1) fail(`KiboDex fora de ordem em ${id} (esperado ${i + 1})`); });
if (DEX_SIZE !== 251) fail(`KiboDex tem ${DEX_SIZE} criaturas, esperado 251`);
const names = new Set<string>();
KIBOMONS.forEach(k => {
  if (names.has(k.name)) fail(`nome repetido: ${k.name}`); names.add(k.name);
  k.types.forEach(t => { if (!TYPE_CHART[t] && t !== 'Normal') fail(`${k.name}: tipo sem tabela ${t}`); });
  k.moves.forEach(m => { if (!MOVES[m.move]) fail(`${k.name}: golpe inexistente ${m.move}`); });
  if (k.evolution && !KIBOMONS.find(x => x.id === k.evolution!.to)) fail(`${k.name}: evolui para id inexistente ${k.evolution.to}`);
  Object.entries(k.stats).forEach(([s, v]) => { if (!(v >= 10 && v <= 160)) fail(`${k.name}: status ${s}=${v}`); });
  if (!/^#[0-9a-f]{6}$/i.test(k.palette[0]) || !/^#[0-9a-f]{6}$/i.test(k.palette[1]) || !/^#[0-9a-f]{6}$/i.test(k.palette[2])) fail(`${k.name}: paleta inválida ${k.palette}`);
});
ok(`${DEX_SIZE} criaturas, nomes únicos, golpes e evoluções válidos`);

// ---- mapas ----
const npcBlock = (rows: string[]) => { const s = new Set<string>(); rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'L' || c === 'C' || c === 'G') s.add(`${x + 1},${y}`); })); return s; };
function nearestSafe(map: { w: number; h: number; rows: string[] }, x0: number, y0: number) {
  const npc = npcBlock(map.rows);
  for (let r = 0; r < 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = x0 + dx, y = y0 + dy, ch = map.rows[y]?.[x];
    if (ch && ch !== 'D' && isWalkable(ch) && !npc.has(`${x},${y}`)) return { x, y };
  }
  return null;
}
function reach(map: { w: number; h: number; rows: string[] }, from: { x: number; y: number }) {
  const npc = npcBlock(map.rows); const seen = new Set<string>([`${from.x},${from.y}`]); const q = [from];
  while (q.length) { const p = q.shift()!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = p.x + dx, y = p.y + dy, ch = map.rows[y]?.[x]; if (!ch || !isWalkable(ch) || npc.has(`${x},${y}`)) continue; const k = `${x},${y}`; if (seen.has(k)) continue; seen.add(k); q.push({ x, y }); } }
  return seen;
}
MAP_ORDER.forEach((id, i) => {
  const m = MAPS[id]; if (!m) { fail(`mapa ausente: ${id}`); return; }
  if (!MAP_META[id]) fail(`${id}: sem MAP_META`);
  m.rows.forEach((r, y) => { if (r.length !== m.w) fail(`${id}: linha ${y} tem ${r.length} colunas, esperado ${m.w}`); });
  if (m.rows.length !== m.h) fail(`${id}: ${m.rows.length} linhas, esperado ${m.h}`);
  const topD = m.rows[0].indexOf('D'), botD = m.rows[m.h - 1].indexOf('D');
  if (i > 0 && topD < 0) fail(`${id}: sem porta norte`);
  if (i < MAP_ORDER.length - 1 && botD < 0) fail(`${id}: sem porta sul`);
  // descendo: nasce perto de (w/2, 1); subindo: perto de (w/2, h-2). Precisa alcançar as duas portas.
  const down = nearestSafe(m, Math.floor(m.w / 2), 1), up = nearestSafe(m, Math.floor(m.w / 2), m.h - 2);
  if (!down || !up) { fail(`${id}: sem ponto de nascimento`); return; }
  for (const [label, sp] of [['descendo', down], ['subindo', up]] as const) {
    const r = reach(m, sp);
    if (i > 0 && !r.has(`${topD},1`)) fail(`${id}: (${label}) não alcança a porta norte`);
    if (i < MAP_ORDER.length - 1 && !r.has(`${botD},${m.h - 2}`)) fail(`${id}: (${label}) não alcança a porta sul`);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const ch = m.rows[y][x];
      if (ch === 'G' || ch === 'C' || ch === 'L') { const adj = [[0, 1], [0, -1], [-1, 0], [1, 0]].some(([dx, dy]) => r.has(`${x + dx},${y + dy}`)); if (!adj) fail(`${id}: ${ch} em (${x},${y}) sem acesso`); }
    }
  }
  // cidade de ginásio precisa ter um G; mapa de liga idem
  const hasG = m.rows.some(r => r.includes('G'));
  if (MAP_META[id]?.gym && !hasG) fail(`${id}: ginásio ${MAP_META[id].gym} sem prédio G`);
  if (MAP_META[id]?.kind === 'league' && !hasG) fail(`${id}: Liga sem portão G`);
  if (MAP_META[id]?.kind === 'route' && !m.rows.some(r => r.includes('g')) && id !== 'estrada-vitoria') fail(`${id}: rota sem grama alta`);
});
ok(`${MAP_ORDER.length} mapas: portas, conectividade e acesso aos prédios`);

// ---- ginásios, liga, travas ----
for (let g = 1; g <= 16; g++) {
  const gym = GYMS.find(x => x.id === g); if (!gym) { fail(`ginásio ${g} ausente`); continue; }
  const mapId = Object.keys(MAP_META).find(k => MAP_META[k].gym === g);
  if (!mapId) fail(`ginásio ${g} sem mapa`);
  else { const gate = exitGate(mapId); if (gate.badges !== g) fail(`${mapId}: trava de saída ${gate.badges}, esperado ${g}`); if (!CITIES.find(c => c.name === gym.city)) fail(`ginásio ${g}: cidade ${gym.city} fora de CITIES`); if (MAP_META[mapId].label !== gym.city) fail(`ginásio ${g}: nome da cidade (${gym.city}) difere do mapa (${MAP_META[mapId].label})`); }
  gym.team.forEach(t => { if (!getKiboMon(t.id) || getKiboMon(t.id).id !== t.id) fail(`ginásio ${g}: time com id ${t.id} inexistente`); });
  if (!GYM_PUZZLES[g]) fail(`ginásio ${g}: sem puzzle`);
  if (g > 1 && gym.team[0].level < GYMS[g - 2].team[0].level) fail(`ginásio ${g}: nível não cresce`);
}
[...ELITE_FOUR, ...ELITE_FOUR_2].forEach(e => e.team.forEach(t => { if (getKiboMon(t.id).id !== t.id) fail(`${e.name}: id ${t.id} inexistente`); }));
[...CHAMPION.team, ...CHAMPION_2.team].forEach(t => { if (getKiboMon(t.id).id !== t.id) fail(`campeão: id ${t.id} inexistente`); });
if (exitGate('liga').flag?.flag !== 'champion') fail('liga deveria exigir campeão para seguir ao Norte');
if (exitGate('estrada-vitoria').badges !== 8 || exitGate('estrada-suprema').badges !== 16) fail('travas das estradas das Ligas');
ok('16 ginásios com mapa, trava, time e puzzle; Elites e Campeões válidos');

// ---- puzzles de empurrar: resolvíveis ----
function solvable(grid: string[]): boolean {
  const rows = grid.map(r => r.split('')); let p = { x: 0, y: 0 }; const stones: string[] = [], targets: string[] = [];
  rows.forEach((r, y) => r.forEach((c, x) => { if (c === '@') p = { x, y }; if (c === 'O') stones.push(`${x},${y}`); if (c === 'X') targets.push(`${x},${y}`); }));
  if (stones.length !== targets.length) return false;
  const wall = (x: number, y: number) => rows[y]?.[x] === '#';
  const key = (px: number, py: number, s: string[]) => `${px},${py}|${[...s].sort().join(';')}`;
  const seen = new Set([key(p.x, p.y, stones)]); const q: [number, number, string[]][] = [[p.x, p.y, stones]];
  while (q.length) {
    const [px, py, s] = q.shift()!;
    if (targets.every(t => s.includes(t))) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = px + dx, ny = py + dy; if (wall(nx, ny)) continue; let ns = s;
      if (s.includes(`${nx},${ny}`)) { const bx = nx + dx, by = ny + dy; if (wall(bx, by) || s.includes(`${bx},${by}`)) continue; ns = s.map(v => (v === `${nx},${ny}` ? `${bx},${by}` : v)); }
      const k = key(nx, ny, ns); if (!seen.has(k)) { seen.add(k); q.push([nx, ny, ns]); }
    }
  }
  return false;
}
Object.entries(GYM_PUZZLES).forEach(([g, d]) => {
  if (d.kind === 'push' && !solvable(d.grid!)) fail(`puzzle do ginásio ${g} não tem solução`);
  if (['levers', 'panels', 'lava', 'colors'].includes(d.kind)) { if (!d.order?.length || !d.labels?.length || d.order.some(i => i < 0 || i >= d.labels!.length)) fail(`puzzle ${g}: order/labels inválidos`); }
  if (d.kind === 'memory' && d.pairs?.length !== 4) fail(`puzzle ${g}: memória precisa de 4 pares`);
});
ok('puzzles de empurrar têm solução; sequências válidas');

// ---- KiboDex obtível jogando ----
const obtainable = new Set<number>([...STARTERS, ...LEGENDARIES, 151, 152, 251]);
CITIES.forEach(c => c.wild.forEach(w => obtainable.add(w.id)));
Object.values(EXTRA_WILD).forEach(l => l.forEach(w => obtainable.add(w.id)));
let grew = true; while (grew) { grew = false; KIBOMONS.forEach(k => { if (obtainable.has(k.id) && k.evolution && !obtainable.has(k.evolution.to)) { obtainable.add(k.evolution.to); grew = true; } }); }
const missing = KIBOMONS.filter(k => !obtainable.has(k.id)).map(k => `#${k.id} ${k.name}`);
if (missing.length) fail(`criaturas impossíveis de obter (${missing.length}): ${missing.slice(0, 12).join(', ')}`);
else ok('as 251 criaturas podem ser obtidas jogando (encontros, evolução, iniciais, Míticos)');

// ---- missões ----
const qid = new Set<string>(); QUESTS.forEach(q => { if (qid.has(q.id)) fail(`missão repetida ${q.id}`); qid.add(q.id); });
ok(`${QUESTS.length} missões com ids únicos`);

console.log(errors ? `\n${errors} erro(s).` : '\nTudo certo.');
process.exit(errors ? 1 : 0);
