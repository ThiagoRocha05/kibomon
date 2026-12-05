import type { PartyMon } from '../battle/battle';
export interface GameState {
  playerName: string;
  rivalName: string;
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
}
export function defaultState(): GameState {
  return {
    playerName: 'Kibo', rivalName: 'Caio', started: false, introDone: false, starterChosen: false, rivalBeaten: false,
    badges: [], money: 1000, orbes: 5, potions: 3, party: [], box: [], seen: [], caught: [],
    mapId: 'quarto', x: 5, y: 5, guided: true, narrationOn: false, volume: 0.5,
    questsDone: [], flags: {}, currentCity: 'Vila Aurora', playtimeMin: 0,
  };
}
