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
  merged.box = s.box ?? [];
  return merged;
}
