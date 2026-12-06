// Batalha por turnos: efetividade, captura, XP, evolução, itens e dinheiro.
import { getKiboMon, type KiboMonDef } from '../data/kibomons';
import { getMove, effectiveness } from '../data/moves';
import { audio } from '../audio/audio';

export interface PartyMon { id: number; level: number; hp: number; maxHp: number; xp: number; nickname?: string; shiny?: boolean; box?: number; }
export function makePartyMon(id: number, level: number): PartyMon {
  const def = getKiboMon(id);
  const maxHp = Math.floor((def.stats.hp * 2 * level) / 100) + level + 10;
  return { id, level, hp: maxHp, maxHp, xp: 0 };
}
export function maxHpFor(m: PartyMon): number { const def = getKiboMon(m.id); return Math.floor((def.stats.hp * 2 * m.level) / 100) + m.level + 10; }
export function movesFor(m: PartyMon): string[] {
  const def = getKiboMon(m.id);
  const learned = def.moves.filter(x => x.level <= m.level).map(x => x.move);
  return learned.slice(-4).length ? learned.slice(-4) : ['Investida'];
}
export function calcDamage(att: PartyMon, defMon: PartyMon, moveName: string): { dmg: number; eff: number; moveType: string; crit: boolean } {
  const move = getMove(moveName); const a = getKiboMon(att.id); const d = getKiboMon(defMon.id);
  if (move.power === 0) return { dmg: 0, eff: 1, moveType: move.type, crit: false };
  const eff = effectiveness(move.type, d.types);
  // Acerto crítico: 1 em 16, dano x1,5. A voz só fala nesse caso (e no super eficaz).
  const crit = Math.random() < 1 / 16;
  const base = Math.floor((((2 * att.level / 5 + 2) * move.power * (a.stats.atk / Math.max(1, d.stats.def))) / 50) + 2);
  const stab = a.types.includes(move.type) ? 1.5 : 1;
  return { dmg: Math.max(1, Math.floor(base * eff * stab * (crit ? 1.5 : 1) * (0.85 + Math.random() * 0.3))), eff, moveType: move.type, crit };
}
export function xpNeeded(level: number): number { return level * 20; }
export function gainXp(m: PartyMon, amount: number): { leveled: boolean; evolvedTo?: number; newLevel: number } {
  m.xp += amount; let leveled = false; let evolvedTo: number | undefined;
  while (m.xp >= xpNeeded(m.level)) { m.xp -= xpNeeded(m.level); m.level++; leveled = true; m.maxHp = maxHpFor(m); m.hp = Math.min(m.maxHp, m.hp + 5); const def = getKiboMon(m.id); if (def.evolution && def.evolution.level && m.level >= def.evolution.level) { evolvedTo = def.evolution.to; m.id = evolvedTo; m.maxHp = maxHpFor(m); m.hp = m.maxHp; audio.evolve(); } }
  return { leveled, evolvedTo, newLevel: m.level };
}
export function captureChance(target: PartyMon, orbes: number): number {
  if (orbes <= 0) return 0;
  const ratio = target.hp / target.maxHp;
  return Math.min(0.9, Math.max(0.1, (1 - ratio) * 0.7 + 0.15));
}
export function tryCapture(target: PartyMon): boolean { return Math.random() < captureChance(target, 1); }
export function wildMonFor(cityWild: { id: number; min: number; max: number }[]): PartyMon {
  const pick = cityWild[Math.floor(Math.random() * cityWild.length)];
  const lvl = pick.min + Math.floor(Math.random() * (pick.max - pick.min + 1));
  const mon = makePartyMon(pick.id, lvl);
  // 1 em 32 selvagens nasce brilhante (shiny): raro, especial e muito cobiçado.
  if (Math.random() < 1 / 32) mon.shiny = true;
  return mon;
}
export function trainerTeam(team: { id: number; level: number }[]): PartyMon[] { return team.map(t => makePartyMon(t.id, t.level)); }
export { getKiboMon };
export type { KiboMonDef };
export function battleIntroText(isWild: boolean, name: string): string { return isWild ? `Um ${name} selvagem apareceu!` : `${name} quer batalhar!`; }
export function narrateBattleHint(moveName: string, eff: number, guided: boolean): string {
  if (!guided) return '';
  if (eff >= 2) return `${moveName} é super eficaz! Use este golpe!`;
  if (eff === 0) return `${moveName} não afeta o rival. Troque de golpe!`;
  if (eff < 1) return `${moveName} é pouco eficaz. Tente outro golpe.`;
  return '';
}
export function playBattleMusic() { audio.playTrack('battle'); }
