// Narração TTS pt-BR (Web Speech API) com fallback visual de legendas.
export class Narration {
  enabled = false;
  private speaking = false;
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
  get isSpeaking() { return this.speaking; }
}
export const narration = new Narration();
