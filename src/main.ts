import './style.css';
import { Game } from './game';
import { ui } from './ui/ui';
import { MAPS } from './world/maps';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const game = new Game(canvas);
game.start();
// Gancho de QA: só existe com ?qa=1 na URL. Usado pelos testes automatizados de fluxo.
if (new URLSearchParams(location.search).has('qa')) { (window as unknown as { __kibomon: Game }).__kibomon = game; (window as unknown as { __kibomonUI: typeof ui }).__kibomonUI = ui; (window as unknown as { __kibomonMaps: typeof MAPS }).__kibomonMaps = MAPS; }

// Some a tela de loading assim que o jogo iniciar (nunca mais branco por 15s)
requestAnimationFrame(() => {
  const el = document.getElementById('loading');
  if (el) { el.classList.add('done'); window.setTimeout(() => el.remove(), 600); }
});

// Mostra controles virtuais em telas de toque
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  document.getElementById('touch')?.classList.add('show');
}

// Segurar o dedo num botao nao abre menu de contexto nem seleciona
document.addEventListener('contextmenu', (e) => { if ((e.target as HTMLElement)?.closest?.('button, #touch, canvas, .pk-btn, .menu-item')) e.preventDefault(); });
