import { DEX_SIZE } from '../data/kibomons';
import type { PartyMon } from '../battle/battle';
import { defaultAppearance, sanitizeAppearance, type Appearance } from '../data/customization';
export interface GameState {
  playerName: string;
  rivalName: string;
  appearance: Appearance;
  started: boolean;
  introDone: boolean;
  starterChosen: boolean;
  rivalBeaten: boolean;
  badges: number[];
  money: number;
  orbes: number;
  potions: number;
  party: PartyMon[];
  box: PartyMon[];
  seen: number[];
  caught: number[];
  mapId: string;
  x: number; y: number;
  guided: boolean;
  narrationOn: boolean;
  volume: number;
  questsDone: string[];
  flags: Record<string, boolean>;
  currentCity: string;
  playtimeMin: number;
  captureStreak: number;
  bestStreak: number;
  shinyCount: number;
  solvedPuzzles: string[];
}
export function defaultState(): GameState {
  return {
    playerName: 'Kibo', rivalName: 'Caio', appearance: defaultAppearance(), started: false, introDone: false, starterChosen: false, rivalBeaten: false,
    badges: [], money: 1000, orbes: 5, potions: 3, party: [], box: [], seen: [], caught: [],
    mapId: 'quarto', x: 5, y: 5, guided: true, narrationOn: false, volume: 0.5,
    questsDone: [], flags: {}, currentCity: 'Madureira — Rua Firmino Fragoso', playtimeMin: 0,
    captureStreak: 0, bestStreak: 0, shinyCount: 0, solvedPuzzles: [],
  };
}
export function migrateState(s: Partial<GameState>): GameState {
  const d = defaultState();
  const merged = { ...d, ...s } as GameState;
  merged.appearance = sanitizeAppearance((s as GameState).appearance);
  merged.captureStreak = s.captureStreak ?? 0;
  merged.bestStreak = s.bestStreak ?? 0;
  merged.shinyCount = s.shinyCount ?? 0;
  merged.solvedPuzzles = s.solvedPuzzles ?? [];
  merged.questsDone = s.questsDone ?? [];
  merged.flags = s.flags ?? {};
  // sanitização por item: save antigo ou com dado estranho não quebra o jogo
  merged.party = Array.isArray(s.party) ? s.party.filter((m): m is PartyMon => !!m && typeof m === 'object').map(sanitizeMon) : [];
  merged.box = Array.isArray(s.box) ? s.box.filter((m): m is PartyMon => !!m && typeof m === 'object').map(sanitizeMon) : [];
  merged.badges = Array.isArray(s.badges) ? s.badges.filter(n => typeof n === 'number') : [];
  merged.seen = Array.isArray(s.seen) ? s.seen.filter(n => typeof n === 'number' && n >= 1 && n <= DEX_SIZE) : [];
  merged.caught = Array.isArray(s.caught) ? s.caught.filter(n => typeof n === 'number' && n >= 1 && n <= DEX_SIZE) : [];
  merged.mapId = typeof s.mapId === 'string' && s.mapId ? s.mapId : 'quarto';
  merged.x = typeof s.x === 'number' ? s.x : 5;
  merged.y = typeof s.y === 'number' ? s.y : 5;
  return merged;
}
/** Um KiboMon do save com valores fora da faixa volta para valores seguros. */
function sanitizeMon(m: PartyMon): PartyMon {
  const id = Number.isInteger(m.id) && m.id >= 1 && m.id <= DEX_SIZE ? m.id : 1;
  const level = typeof m.level === 'number' && m.level >= 1 ? Math.floor(m.level) : 1;
  const maxHp = typeof m.maxHp === 'number' && m.maxHp >= 1 ? Math.floor(m.maxHp) : 10;
  const hp = typeof m.hp === 'number' ? Math.max(0, Math.min(maxHp, Math.floor(m.hp))) : maxHp;
  const xp = typeof m.xp === 'number' && m.xp >= 0 ? Math.floor(m.xp) : 0;
  return { ...m, id, level, maxHp, hp, xp, box: typeof m.box === 'number' ? m.box : undefined, shiny: !!m.shiny };
}
