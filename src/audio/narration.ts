// Narração TTS pt-BR (Web Speech API) com fallback visual de legendas.
export class Narration {
  enabled = false;
  private speaking = false;
  /** Trava curta entre falas de batalha, para a voz não empilhar. */
  private lastBattleAt = 0;
  setEnabled(v: boolean) { this.enabled = v; if (!v) this.stop(); }
  toggle(): boolean { this.setEnabled(!this.enabled); return this.enabled; }
  stop() { try { window.speechSynthesis?.cancel(); } catch { /* sem TTS */ } this.speaking = false; }
  speak(text: string, subtitleEl?: HTMLElement | null) {
    if (subtitleEl) { subtitleEl.textContent = text; subtitleEl.classList.add('show'); window.setTimeout(() => subtitleEl.classList.remove('show'), Math.min(9000, 2500 + text.length * 55)); }
    if (!this.enabled) return;
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'pt-BR'; u.rate = 1.0; u.pitch = 1.0;
      const voices = window.speechSynthesis.getVoices();
      const pt = voices.find(v => v.lang?.toLowerCase().startsWith('pt-br')) || voices.find(v => v.lang?.toLowerCase().startsWith('pt'));
      if (pt) u.voice = pt;
      u.onend = () => { this.speaking = false; };
      this.speaking = true;
      window.speechSynthesis.speak(u);
    } catch { /* fallback visual já exibido */ }
  }
  /**
   * Narração de batalha: a voz só fala o crítico e o final.
   * 'critical' respeita uma trava curta (~1,2 s) para não empilhar falas;
   * 'final' sempre fala e cancela a fala anterior (a vitória/derrota
   * passa por cima de qualquer fala crítica que ainda esteja no ar).
   * Golpe comum não passa por aqui: o log de texto mostra tudo, a voz fica quieta.
   */
  speakBattle(text: string, kind: 'critical' | 'final') {
    if (kind !== 'critical' && kind !== 'final') return;
    if (!this.enabled) return;
    if (kind === 'critical') {
      const now = Date.now();
      if (now - this.lastBattleAt < 1200) return;
      this.lastBattleAt = now;
    }
    this.speak(text); // speak() já cancela a fala anterior
  }
  get isSpeaking() { return this.speaking; }
}
export const narration = new Narration();
