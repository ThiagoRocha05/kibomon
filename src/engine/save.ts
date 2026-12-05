import type { GameState } from './state';
export const SAVE_KEY = 'kibomon-save-v1';
export function saveGame(state: GameState): void { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* sem storage */ } }
export function loadGame(): GameState | null { try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) as GameState : null; } catch { return null; } }
export function hasSave(): boolean { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } }
export function exportSave(state: GameState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kibomon-save.json'; a.click(); URL.revokeObjectURL(a.href);
}
export function importSave(file: File): Promise<GameState> { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { try { res(JSON.parse(String(r.result)) as GameState); } catch (e) { rej(e); } }; r.onerror = () => rej(r.error); r.readAsText(file); }); }
