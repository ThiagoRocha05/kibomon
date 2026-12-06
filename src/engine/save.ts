import { DEX_SIZE } from '../data/kibomons';
import type { GameState } from './state';
import type { PartyMon } from '../battle/battle';
export const SAVE_KEY = 'kibomon-save-v1';
export function saveGame(state: GameState): void { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* sem storage */ } }

/** Valida a estrutura mínima de um save antes de aplicar. Rejeita JSON inválido, de outro formato ou com dados quebrados, sem apagar o save atual. */
function isPartyMon(v: unknown): v is PartyMon {
  if (!v || typeof v !== 'object') return false;
  const m = v as Record<string, unknown>;
  return typeof m.id === 'number' && Number.isInteger(m.id) && m.id >= 1 && m.id <= DEX_SIZE
    && typeof m.level === 'number' && m.level >= 1
    && typeof m.hp === 'number' && m.hp >= 0
    && typeof m.maxHp === 'number' && m.maxHp >= 1
    && typeof m.xp === 'number' && m.xp >= 0;
}
export function validateSave(v: unknown): v is GameState {
  if (!v || typeof v !== 'object') return false;
  const s = v as Partial<GameState> & Record<string, unknown>;
  if (typeof s.mapId !== 'string' || !s.mapId) return false;
  if (!Array.isArray(s.party) || !s.party.every(isPartyMon)) return false;
  if (!Array.isArray(s.box) || !s.box.every(isPartyMon)) return false;
  if (!Array.isArray(s.badges) || !s.badges.every(n => typeof n === 'number')) return false;
  if (!Array.isArray(s.seen) || !Array.isArray(s.caught)) return false;
  if (typeof s.money !== 'number' || typeof s.orbes !== 'number' || typeof s.potions !== 'number') return false;
  if (typeof s.x !== 'number' || typeof s.y !== 'number') return false;
  return true;
}
export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!validateSave(parsed)) {
      // save corrompido: preserva uma cópia bruta e não apaga o original
      try { localStorage.setItem(`${SAVE_KEY}-backup`, raw); } catch { /* sem storage */ }
      return null;
    }
    return parsed;
  } catch { return null; }
}
export function hasSave(): boolean { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } }
export function exportSave(state: GameState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kibomon-save.json'; a.click(); URL.revokeObjectURL(a.href);
}
export function importSave(file: File): Promise<GameState> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(r.result));
        if (!validateSave(parsed)) { rej(new Error('Save inválido: estrutura fora do esperado.')); return; }
        res(parsed);
      } catch (e) { rej(e); }
    };
    r.onerror = () => rej(r.error); r.readAsText(file);
  });
}
