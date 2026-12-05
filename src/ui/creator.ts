// Tela de criação de personagem do KiboMon (Espelho do Treinador).
// Menino/menina, nome, 7 penteados, cores de cabelo, pele, olhos, roupa e cor da roupa.
// Preview em pixel art ao vivo, botões grandes, amigável para crianças e toque.
import { HAIR_STYLES, HAIR_COLORS, SKIN_TONES, EYE_COLORS, OUTFITS, OUTFIT_COLORS, NAME_SUGGESTIONS, type Appearance } from '../data/customization';
import { makePlayerSprite } from '../engine/sprites';

export interface CreatorResult { appearance: Appearance; rivalName: string; }

function el(id: string): HTMLElement { return document.getElementById(id)!; }

export function showCreator(opts: {
  initial: Appearance;
  rivalName: string;
  title?: string;
  confirmLabel?: string;
  onConfirm: (r: CreatorResult) => void;
  onCancel?: () => void;
  narrate?: (text: string) => void;
}): void {
  const app: Appearance = { ...opts.initial };
  let rival = opts.rivalName || 'Caio';
  // Criador em 3 passos curtos, para crianças: 1) quem é você, 2) cabelo,
  // 3) visual. Um passo por tela, botões grandes, sem rolagem infinita.
  let step = 0;
  const m = el('menu');
  m.classList.add('show');

  const swatches = (kind: string, items: { name: string; hex: string }[], current: string) =>
    items.map(c => `<button class="swatch ${current === c.hex ? 'sel' : ''}" data-kind="${kind}" data-hex="${c.hex}" style="background:${c.hex}" title="${c.name}" aria-label="${c.name}"></button>`).join('');
  const choiceBtns = (kind: string, items: { name: string }[], current: number) =>
    items.map((c, i) => `<button class="choice-btn ${current === i ? 'sel' : ''}" data-kind="${kind}" data-i="${i}">${c.name}</button>`).join('');

  const render = () => {
    const steps = ['Passo 1 de 3 • Quem é você?', 'Passo 2 de 3 • Cabelo', 'Passo 3 de 3 • Visual'];
    const stepBody = step === 0 ? `
      <label class="creator-label">Seu nome (até 12 letras)
        <input id="creator-name" class="creator-input" type="text" maxlength="12" value="${app.name.replace(/"/g, '')}" placeholder="Digite seu nome" />
      </label>
      <button id="creator-suggest" class="hud-btn">🎲 Sortear um nome legal</button>
      <div class="creator-section"><b>Você é menino ou menina?</b>
        <div class="creator-row">
          <button class="choice-btn ${app.gender === 'menino' ? 'sel' : ''}" data-gender="menino">👦 Menino</button>
          <button class="choice-btn ${app.gender === 'menina' ? 'sel' : ''}" data-gender="menina">👧 Menina</button>
        </div>
      </div>
      <label class="creator-label">Nome do seu Rival
        <input id="creator-rival" class="creator-input" type="text" maxlength="12" value="${rival.replace(/"/g, '')}" placeholder="Nome do Rival" />
      </label>` : step === 1 ? `
      <div class="creator-section"><b>💇 Penteado</b><div class="creator-row">${choiceBtns('hairStyle', HAIR_STYLES, app.hairStyle)}</div>
        <small>${HAIR_STYLES[app.hairStyle]?.desc || ''}</small></div>
      <div class="creator-section"><b>🎨 Cor do cabelo</b><div class="creator-row">${swatches('hairColor', HAIR_COLORS, app.hairColor)}</div>
        <small>${HAIR_COLORS.find(c => c.hex === app.hairColor)?.name || ''}</small></div>` : `
      <div class="creator-section"><b>🧑 Cor da pele</b><div class="creator-row">${swatches('skin', SKIN_TONES, app.skin)}</div>
        <small>${SKIN_TONES.find(c => c.hex === app.skin)?.name || ''}</small></div>
      <div class="creator-section"><b>👀 Cor dos olhos</b><div class="creator-row">${swatches('eyeColor', EYE_COLORS, app.eyeColor)}</div>
        <small>${EYE_COLORS.find(c => c.hex === app.eyeColor)?.name || ''}</small></div>
      <div class="creator-section"><b>👕 Roupa</b><div class="creator-row">${choiceBtns('outfit', OUTFITS, app.outfit)}</div>
        <small>${OUTFITS[app.outfit]?.desc || ''}</small></div>
      <div class="creator-section"><b>🌈 Cor da roupa</b><div class="creator-row">${swatches('outfitColor', OUTFIT_COLORS, app.outfitColor)}</div>
        <small>${OUTFIT_COLORS.find(c => c.hex === app.outfitColor)?.name || ''}</small></div>`;
    const nav = step < 2
      ? `<div class="creator-nav">${step > 0 ? '<button id="creator-back" class="creator-back">← Voltar</button>' : ''}<button id="creator-next" class="creator-ok">Próximo →</button></div>`
      : `<div class="creator-nav"><button id="creator-back" class="creator-back">← Voltar</button><button id="creator-ok" class="creator-ok">${opts.confirmLabel || '▶ Começar a aventura!'}</button></div>`;
    m.innerHTML = `<div class="menu-card creator-card">
      <h2>🪞 ${opts.title || 'Crie seu treinador!'}</h2>
      <p class="creator-step">${steps[step]}</p>
      <img id="creator-preview" class="creator-preview" src="${makePlayerSprite(app, 160)}" alt="Prévia do seu treinador" />
      <div class="creator-name">${app.name || 'Sem nome'} • ${app.gender === 'menina' ? 'Menina' : 'Menino'}</div>
      ${stepBody}
      ${nav}
      ${opts.onCancel ? '<button id="creator-cancel" class="menu-close">Voltar sem mudar</button>' : ''}
      <p class="title-foot">Dica: você pode trocar o visual depois, no Espelho do quarto ou no menu.</p>
    </div>`;

    const updatePreview = () => {
      const img = document.getElementById('creator-preview') as HTMLImageElement | null;
      if (img) img.src = makePlayerSprite(app, 160);
      const nm = document.querySelector('.creator-name');
      if (nm) nm.textContent = `${app.name || 'Sem nome'} • ${app.gender === 'menina' ? 'Menina' : 'Menino'}`;
    };
    const refresh = () => render();

    document.getElementById('creator-name')?.addEventListener('input', (e) => {
      app.name = (e.target as HTMLInputElement).value.slice(0, 12);
      updatePreview();
    });
    document.getElementById('creator-rival')?.addEventListener('input', (e) => {
      rival = (e.target as HTMLInputElement).value.slice(0, 12);
    });
    document.getElementById('creator-suggest')?.addEventListener('click', () => {
      app.name = NAME_SUGGESTIONS[Math.floor(Math.random() * NAME_SUGGESTIONS.length)];
      refresh();
      opts.narrate?.(`Que tal o nome ${app.name}?`);
    });
    m.querySelectorAll('[data-gender]').forEach(b => b.addEventListener('click', () => {
      app.gender = (b as HTMLElement).dataset.gender as Appearance['gender'];
      opts.narrate?.(app.gender === 'menina' ? 'Você escolheu menina!' : 'Você escolheu menino!');
      refresh();
    }));
    m.querySelectorAll('[data-kind]').forEach(b => {
      b.addEventListener('click', () => {
        const kind = (b as HTMLElement).dataset.kind!;
        const hex = (b as HTMLElement).dataset.hex;
        const i = (b as HTMLElement).dataset.i;
        if (kind === 'hairStyle' && i !== undefined) app.hairStyle = Number(i);
        if (kind === 'outfit' && i !== undefined) app.outfit = Number(i);
        if (kind === 'hairColor' && hex) app.hairColor = hex;
        if (kind === 'skin' && hex) app.skin = hex;
        if (kind === 'eyeColor' && hex) app.eyeColor = hex;
        if (kind === 'outfitColor' && hex) app.outfitColor = hex;
        refresh();
      });
    });
    document.getElementById('creator-next')?.addEventListener('click', () => { step = Math.min(2, step + 1); render(); });
    document.getElementById('creator-back')?.addEventListener('click', () => { step = Math.max(0, step - 1); render(); });
    document.getElementById('creator-ok')?.addEventListener('click', () => {
      if (!app.name.trim()) app.name = 'Kibo';
      if (!rival.trim()) rival = 'Caio';
      m.classList.remove('show');
      opts.onConfirm({ appearance: { ...app, name: app.name.trim() }, rivalName: rival.trim() });
    });
    document.getElementById('creator-cancel')?.addEventListener('click', () => {
      m.classList.remove('show');
      opts.onCancel?.();
    });
  };

  render();
  opts.narrate?.('Crie o seu treinador! Escolha se é menino ou menina, escreva o seu nome, escolha o cabelo, a roupa e as cores. Olhe a prévia, ficou demais!');
}
