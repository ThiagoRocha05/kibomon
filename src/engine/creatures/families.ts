// Direção de arte por linha evolutiva. Cada família tem um arquétipo (plano
// de corpo), parâmetros e, quando a paleta do dado não combina com o animal
// de inspiração, cores escolhidas à mão [corpo, secundária, destaque].
// As evoluções herdam a mesma família: mesma paleta e traços, só crescem.
import { getKiboMon } from '../../data/kibomons';

export interface Family {
  ids: number[];
  arch: string;
  p?: Record<string, any>;
  col?: [string, string, string];
  /** Parâmetros extras por estágio (índice 0 = primeira forma). */
  per?: Record<string, any>[];
  /** Animal ou conceito de inspiração (documentação e animalOf). */
  ref: string;
}

export const FAMILIES: Family[] = [
  // ---------------- Região 1
  { ids: [1, 2, 3], arch: 'quad', ref: 'broto-filhote', p: { ears: 'round', tail: 'stub', extra: ['leaf'], pattern: 'spots' }, col: ['#5fd38a', '#2f8f57', '#a3e635'], per: [{}, { extra: ['leaf'], ears: 'pointy' }, { extra: ['flowerback'], ears: 'pointy', horns: true }] },
  { ids: [4, 5, 6], arch: 'quad', ref: 'gato-de-fogo', p: { ears: 'pointy', tail: 'flame', extra: ['flame'], whiskers: true }, col: ['#f97316', '#9a3412', '#facc15'], per: [{}, { pattern: 'stripes' }, { pattern: 'stripes', wings: 'flame', horns: true }] },
  { ids: [7, 8, 9], arch: 'fish', ref: 'peixinho', p: { fins: 'frill' }, col: ['#38bdf8', '#0c4a6e', '#bae6fd'], per: [{}, { fins: 'long' }, { fins: 'crown' }] },
  { ids: [10, 11, 12], arch: 'quad', ref: 'tatu', p: { ears: 'round', tail: 'scaled', snout: 'long', extra: ['shell'], gems: true }, col: ['#d6a86e', '#6c7fd8', '#bfe3ff'], per: [{}, {}, { extra: ['shell', 'claws'] }] },
  { ids: [13, 14, 15], arch: 'dragon', ref: 'dragaozinho-alado', p: { wings: 'bat', horns: 'nub', pose: 'sit' }, col: ['#8bc34a', '#33691e', '#ffd54f'], per: [{}, { horns: 'curve' }, { wings: 'insect', horns: 'curve', pose: 'stand' }] },
  { ids: [16, 17, 18], arch: 'biped', ref: 'buldogue-boxeador', p: { ears: 'floppy', gloves: true, snout: 'muzzle', tail: 'stub' }, col: ['#e9a46b', '#7a3e1d', '#ef4444'], per: [{}, { belt: true }, { belt: true, horns: true, tail: 'long' }] },
  { ids: [19, 20, 21], arch: 'ghost', ref: 'sombrinha-assombrada', p: { kind: 'umbrella' }, col: ['#8b5cf6', '#3b2a6b', '#f472b6'], per: [{}, {}, { crescent: true }] },
  { ids: [22, 23, 24], arch: 'blob', ref: 'bolha', p: { kind: 'bubble' }, col: ['#7dd3fc', '#2563eb', '#f9a8d4'] },
  { ids: [25, 26, 27], arch: 'fairy', ref: 'fada-de-metal', p: { wings: 'metal', hair: 'bob' }, col: ['#cbd5e1', '#c2410c', '#fb923c'], per: [{ wings: 'stub' }, {}, { crown: true }] },
  { ids: [28, 29, 30], arch: 'bird', ref: 'gaivota', p: { beak: 'long', tail: 'fork' }, col: ['#f1f5f9', '#64748b', '#f59e0b'], per: [{}, { crest: 'tuft' }, { crest: 'tuft', spread: true }] },
  { ids: [31, 32, 33], arch: 'plant', ref: 'mandragora', p: { kind: 'radish' }, col: ['#f0c9a0', '#5aa14a', '#f472b6'], per: [{}, { wings: true }, { dragon: true }] },
  { ids: [34, 35, 36], arch: 'quad', ref: 'toupeira', p: { ears: 'none', snout: 'pig', extra: ['claws'], eyes: 'bead', tail: 'stub', bigSnout: true }, col: ['#8d6e63', '#4e342e', '#f8bbd0'], per: [{}, {}, { extra: ['claws', 'shell'] }] },
  { ids: [37, 38, 39], arch: 'eye', ref: 'olho-flutuante', col: ['#c4b5fd', '#6d28d9', '#fde047'] },
  { ids: [40, 41, 42], arch: 'rock', ref: 'pedra-com-musgo', p: { kind: 'boulder' }, col: ['#a8a29e', '#57534e', '#86efac'], per: [{}, { hat: true }, { arms: true }] },
  { ids: [43, 44, 45], arch: 'robot', ref: 'latinha', p: { kind: 'can' }, col: ['#d4a24c', '#7c5a1e', '#4ade80'], per: [{}, {}, { tail: true }] },
  { ids: [46, 47, 48], arch: 'ghost', ref: 'fantasma-de-lencol', p: { kind: 'sheet' }, col: ['#e0e7ff', '#818cf8', '#a5b4fc'], per: [{}, { fire: true }, { bolt: true }] },
  { ids: [49, 50, 51], arch: 'blob', ref: 'chama-viva', p: { kind: 'flame' }, col: ['#fb923c', '#c2410c', '#fde047'], per: [{}, {}, { rock: true }] },
  { ids: [52, 53, 54], arch: 'quad', ref: 'ourico-de-espinhos', p: { ears: 'round', snout: 'short', extra: ['spikes'], tail: 'stub' }, col: ['#e6c9a8', '#2f855a', '#c084fc'], per: [{}, {}, { wingsBird: true }] },
  { ids: [55, 56, 57], arch: 'star', ref: 'estrela', p: { kind: 'star' }, col: ['#fde047', '#f59e0b', '#7dd3fc'], per: [{}, { wings: true }, { sea: true }] },
  { ids: [58, 59, 60], arch: 'blob', ref: 'gosma', p: { kind: 'slime' }, col: ['#a3e635', '#4d7c0f', '#f472b6'], per: [{}, {}, { beetle: true }] },
  { ids: [61, 62, 63], arch: 'insect', ref: 'abelha', p: { kind: 'bee' }, col: ['#facc15', '#3f2a14', '#e0f2fe'] },
  { ids: [64, 65, 66], arch: 'robot', ref: 'parafuso', p: { kind: 'screw' }, col: ['#b8c2cc', '#4b5563', '#f59e0b'] },
  { ids: [67, 68, 69], arch: 'biped', ref: 'ursinho-monge', p: { ears: 'round', headband: true, eyes: 'closed', snout: 'muzzle' }, col: ['#a1887f', '#5d4037', '#a78bfa'], per: [{}, { gloves: true, eyes: 'fierce' }, { gloves: true, armor: true, eyes: 'fierce' }] },
  { ids: [70, 71, 72], arch: 'robot', ref: 'robo-boxeador', p: { kind: 'boxer' }, col: ['#3b82f6', '#1e3a8a', '#facc15'] },
  { ids: [73, 74, 75], arch: 'star', ref: 'floco-de-neve', p: { kind: 'snowflake' }, col: ['#e0f2fe', '#7dd3fc', '#bae6fd'] },
  { ids: [76, 77, 78], arch: 'rock', ref: 'golem-de-cascalho', p: { kind: 'golem' }, col: ['#9ca3af', '#4b5563', '#fb923c'], per: [{}, { ice: true }, { crystals: true }] },
  { ids: [79, 80, 81], arch: 'quad', ref: 'coelho-da-lua', p: { ears: 'long', tail: 'stub', extra: ['crescent'] }, col: ['#ede9fe', '#7c3aed', '#fde68a'], per: [{}, { extra: ['crescent', 'gem'] }, { extra: ['crescent', 'flowerback'] }] },
  { ids: [82, 83, 84], arch: 'robot', ref: 'engrenagem', p: { kind: 'gear' }, col: ['#94a3b8', '#475569', '#a855f7'], per: [{}, {}, { wings: true }] },
  { ids: [85, 86, 87], arch: 'blob', ref: 'espirito-do-vento', p: { kind: 'wind' }, col: ['#c7d2fe', '#6366f1', '#f0abfc'], per: [{}, { wings: true }, { wings: true }] },
  { ids: [88, 89, 90], arch: 'blob', ref: 'onda', p: { kind: 'wave' }, col: ['#38bdf8', '#1e40af', '#e0f2fe'], per: [{}, {}, { wings: true }] },
  { ids: [91, 92, 93], arch: 'dragon', ref: 'dragao-eletrico', p: { wings: 'none', horns: 'bolt', pose: 'biped' }, col: ['#facc15', '#1e3a8a', '#38bdf8'], per: [{}, {}, { wings: 'bat' }] },
  { ids: [94, 95, 96], arch: 'fish', ref: 'arraia', p: { kind: 'ray' }, col: ['#6a8fb5', '#2c4466', '#22d3ee'] },
  { ids: [97, 98, 99], arch: 'insect', ref: 'mariposa', p: { kind: 'moth' }, col: ['#d6c08a', '#7c5a2a', '#fde68a'] },
  { ids: [100, 101, 102], arch: 'dragon', ref: 'dragao-de-bolso', p: { wings: 'bat', horns: 'nub', pose: 'sit' }, col: ['#c084fc', '#581c87', '#86efac'], per: [{}, { horns: 'curve', pose: 'stand' }, { horns: 'curve', pose: 'stand', leaves: true }] },
  { ids: [103, 104, 105], arch: 'insect', ref: 'formiga', p: { kind: 'ant' }, col: ['#c2410c', '#431407', '#fde68a'] },
  { ids: [106, 107, 108], arch: 'bat', ref: 'morcego', col: ['#6d5a9c', '#2e1f4f', '#f0abfc'] },
  { ids: [109, 110, 111], arch: 'dragon', ref: 'lagartixa', p: { wings: 'none', horns: 'none', pose: 'lizard', frill: false }, col: ['#a3e635', '#3f6212', '#fde047'], per: [{}, {}, { frill: true }] },
  { ids: [112, 113, 114], arch: 'frog', ref: 'sapo-venenoso', col: ['#22d3ee', '#1e1b4b', '#facc15'] },
  { ids: [115, 116, 117], arch: 'bird', ref: 'pavao-vaidoso', p: { beak: 'short', crest: 'fan', tail: 'peacock' }, col: ['#14b8a6', '#1e3a8a', '#facc15'], per: [{}, {}, { spread: true }] },
  { ids: [118, 119, 120], arch: 'quad', ref: 'pangolim-de-metal', p: { ears: 'none', snout: 'long', tail: 'scaled', extra: ['scales'] }, col: ['#e8d5b0', '#b07a3e', '#a78bfa'], per: [{}, {}, { extra: ['scales', 'claws'] }] },
  { ids: [121, 122, 123], arch: 'insect', ref: 'borboleta-folha', p: { kind: 'butterfly' }, col: ['#f59e0b', '#7c2d12', '#a7f3d0'] },
  { ids: [124, 125, 126], arch: 'seal', ref: 'morsa-de-gelo', col: ['#cbd5e1', '#64748b', '#f8fafc'] },
  { ids: [127, 128, 129], arch: 'fish', ref: 'golfinho', p: { kind: 'dolphin' }, col: ['#60a5fa', '#1e3a8a', '#e0f2fe'] },
  { ids: [130, 131, 132], arch: 'bird', ref: 'passarinho-redondo', p: { beak: 'short', tail: 'short', round: true }, col: ['#fde047', '#16a34a', '#fef9c3'], per: [{}, { crest: 'tuft' }, { crest: 'tuft', spread: true }] },
  { ids: [133, 134, 135], arch: 'bird', ref: 'coruja-maga', p: { beak: 'hook', owl: true, tail: 'short' }, col: ['#7c6a9e', '#3b2f5a', '#f0abfc'], per: [{}, {}, { spread: true }] },
  { ids: [136, 137, 138], arch: 'frog', ref: 'axolote', p: { axolotl: true }, col: ['#f9a8d4', '#be185d', '#fde68a'] },
  { ids: [139, 140, 141], arch: 'crab', ref: 'ermitao-castelo', col: ['#f97316', '#9a3412', '#fde68a'] },
  { ids: [142, 143], arch: 'insect', ref: 'libelula', p: { kind: 'dragonfly' }, col: ['#5eead4', '#0f766e', '#f0abfc'] },
  { ids: [144], arch: 'legendBird', ref: 'ave-do-gelo', p: { el: 'ice' }, col: ['#bae6fd', '#0369a1', '#e0f2fe'] },
  { ids: [145], arch: 'legendBird', ref: 'ave-do-trovao', p: { el: 'thunder' }, col: ['#facc15', '#1e293b', '#fef08a'] },
  { ids: [146], arch: 'legendBird', ref: 'ave-de-fogo', p: { el: 'fire' }, col: ['#f97316', '#7f1d1d', '#fde047'] },
  { ids: [147, 148, 149], arch: 'dragon', ref: 'dragao-nobre', p: { wings: 'bat', horns: 'curve', pose: 'sit', neck: true }, col: ['#818cf8', '#312e81', '#fde68a'], per: [{ wings: 'stub' }, { pose: 'stand' }, { pose: 'stand' }] },
  { ids: [150], arch: 'cosmic', ref: 'guardiao-cosmico', col: ['#e879f9', '#3b0764', '#fde68a'] },
  { ids: [151], arch: 'fairy', ref: 'fada-mitica', p: { wings: 'butterfly', hair: 'long', crown: true, halo: true }, col: ['#fbcfe8', '#db2777', '#fef3c7'] },
  { ids: [152], arch: 'ghost', ref: 'gato-fantasma-da-lua', p: { kind: 'mooncat' }, col: ['#a78bfa', '#1e1b4b', '#fde68a'] },
  // ---------------- Região 2
  { ids: [153, 154, 155], arch: 'insect', ref: 'besouro-folha', p: { kind: 'beetle' }, col: ['#84cc16', '#3f6212', '#f472b6'] },
  { ids: [156, 157, 158], arch: 'serpent', ref: 'cipo', p: { kind: 'vine' }, col: ['#4ade80', '#166534', '#f472b6'] },
  { ids: [159, 160, 161], arch: 'fish', ref: 'piranha', p: { kind: 'piranha' }, col: ['#64748b', '#1e293b', '#ef4444'] },
  { ids: [162, 163, 164], arch: 'bird', ref: 'arara', p: { beak: 'hook', tail: 'long', crest: 'tuft' }, col: ['#ef4444', '#2563eb', '#facc15'], per: [{}, {}, { spread: true }] },
  { ids: [165, 166, 167], arch: 'bird', ref: 'tucano', p: { beak: 'toucan', tail: 'short' }, col: ['#27272a', '#f8fafc', '#f97316'], per: [{}, {}, { spread: true }] },
  { ids: [168, 169, 170], arch: 'insect', ref: 'vagalume', p: { kind: 'firefly' }, col: ['#5a6f94', '#2a3654', '#d9f99d'] },
  { ids: [171, 172, 173], arch: 'blob', ref: 'nuvem', p: { kind: 'cloud' }, col: ['#f1f5f9', '#94a3b8', '#7dd3fc'] },
  { ids: [174, 175, 176], arch: 'blob', ref: 'redemoinho-dragao', p: { kind: 'wind', dragon: true }, col: ['#a5f3fc', '#0e7490', '#fde047'], per: [{}, { wings: true }, { wings: true }] },
  { ids: [177, 178, 179], arch: 'plant', ref: 'toco-do-cerrado', p: { kind: 'stump' }, col: ['#a16207', '#422006', '#facc15'] },
  { ids: [180, 181, 182], arch: 'dragon', ref: 'jacare', p: { wings: 'none', horns: 'none', pose: 'croc' }, col: ['#4d7c0f', '#1a2e05', '#fef9c3'] },
  { ids: [183, 184, 185], arch: 'quad', ref: 'onca', p: { ears: 'round', tail: 'long', pattern: 'rosettes', whiskers: true }, col: ['#f2b544', '#3b2410', '#fff7e0'] },
  { ids: [186, 187, 188], arch: 'biped', ref: 'preguica', p: { ears: 'none', arms: 'long', sleepy: true, eyes: 'sleepy', mask: true, mouth: 'smile' }, col: ['#a8a29e', '#57534e', '#fef3c7'], per: [{}, {}, { flowerHat: true }] },
  { ids: [189, 190, 191], arch: 'biped', ref: 'sagui-capoeirista', p: { ears: 'tuft', tail: 'ring', pants: true, belt: true }, col: ['#a1887f', '#f5f5f4', '#facc15'] },
  { ids: [192, 193, 194], arch: 'robot', ref: 'cabaca-berimbau', p: { kind: 'gourd' }, col: ['#d97706', '#78350f', '#22c55e'] },
  { ids: [195, 196, 197], arch: 'robot', ref: 'rebite-blindado', p: { kind: 'bot' }, col: ['#94a3b8', '#334155', '#f97316'] },
  { ids: [198, 199, 200], arch: 'quad', ref: 'ratinho-de-corda', p: { ears: 'mouse', tail: 'key', snout: 'short', whiskers: true }, col: ['#cbb98a', '#6b5a2e', '#fde047'], per: [{}, {}, { extra: ['gem'] }] },
  { ids: [201, 202, 203], arch: 'robot', ref: 'farol', p: { kind: 'lighthouse' }, col: ['#f8fafc', '#dc2626', '#fde047'] },
  { ids: [204, 205, 206], arch: 'blob', ref: 'bola-de-geada', p: { kind: 'frost' }, col: ['#bae6fd', '#0284c7', '#f0f9ff'] },
  { ids: [207, 208, 209], arch: 'rock', ref: 'cristal', p: { kind: 'crystal' }, col: ['#c4b5fd', '#5b21b6', '#a5f3fc'] },
  { ids: [210, 211, 212], arch: 'blob', ref: 'gota-de-cachoeira', p: { kind: 'drop' }, col: ['#38bdf8', '#075985', '#e0f2fe'], per: [{}, {}, { dragon: true }] },
  { ids: [213, 214, 215], arch: 'serpent', ref: 'serpente-azul', p: { kind: 'snake' }, col: ['#3b82f6', '#1e3a8a', '#fde047'], per: [{}, {}, { horns: true }] },
  { ids: [216, 217, 218], arch: 'ghost', ref: 'vela', p: { kind: 'candle' }, col: ['#fef3c7', '#b45309', '#a78bfa'] },
  { ids: [219, 220], arch: 'bird', ref: 'tuiuiu', p: { beak: 'long', heron: true, tail: 'short' }, col: ['#f8fafc', '#1f2937', '#dc2626'] },
  { ids: [221, 222], arch: 'quad', ref: 'tamandua', p: { ears: 'round', snout: 'anteater', tail: 'bushy', pattern: 'sash' }, col: ['#a8896c', '#3f2d20', '#f5e6d3'] },
  { ids: [223, 224], arch: 'serpent', ref: 'boitata', p: { kind: 'firesnake' }, col: ['#4060d8', '#1a2566', '#5eead4'] },
  { ids: [225, 226], arch: 'quad', ref: 'lobinho-da-lua', p: { ears: 'pointy', tail: 'bushy', snout: 'short', cheekFluff: true, extra: ['crescent'] }, col: ['#6b5bd6', '#2e2566', '#fde68a'], per: [{}, { stand: true }] },
  { ids: [227, 228], arch: 'biped', ref: 'curupira', p: { ears: 'pointy', hair: 'flame', feet: 'back', faceMask: false }, col: ['#4ade80', '#166534', '#f97316'] },
  { ids: [229, 230], arch: 'fairy', ref: 'fadinha-de-fitas', p: { wings: 'ribbon', hair: 'buns' }, col: ['#fbcfe8', '#ec4899', '#facc15'] },
  { ids: [231, 232], arch: 'plant', ref: 'coral', p: { kind: 'coral' }, col: ['#fb7185', '#9f1239', '#7dd3fc'] },
  { ids: [233, 234], arch: 'robot', ref: 'bigorna-da-forja', p: { kind: 'anvil' }, col: ['#64748b', '#1e293b', '#f97316'] },
  { ids: [235, 236], arch: 'biped', ref: 'tatu-soldado', p: { ears: 'round', helmet: true, armor: true, boots: true, eyes: 'fierce' }, col: ['#a8a29e', '#475569', '#ef4444'] },
  { ids: [237, 238], arch: 'plant', ref: 'pinheirinho', p: { kind: 'pine' }, col: ['#22c55e', '#14532d', '#fde047'] },
  { ids: [239, 240], arch: 'star', ref: 'floco-fada', p: { kind: 'snowflake', fairy: true }, col: ['#dbeafe', '#93c5fd', '#f9a8d4'] },
  { ids: [241, 242], arch: 'plant', ref: 'orquidea', p: { kind: 'orchid' }, col: ['#e879f9', '#86198f', '#fef08a'] },
  { ids: [243, 244], arch: 'quad', ref: 'feneco-vidente', p: { ears: 'fox', tail: 'fox', extra: ['gem'], eyes: 'sleepy' }, col: ['#f9a8d4', '#9d174d', '#a5f3fc'], per: [{}, { eyes: 'closed' }] },
  { ids: [245], arch: 'serpent', ref: 'iara', p: { kind: 'iara' }, col: ['#5eead4', '#0f766e', '#fde68a'] },
  { ids: [246], arch: 'quad', ref: 'porco-do-mato-de-fogo-verde', p: { ears: 'pointy', snout: 'pig', tail: 'curly', extra: ['tusks', 'gflame'], stand: true, bigSnout: true }, col: ['#7a5a44', '#3b2a20', '#bbf7d0'] },
  { ids: [247], arch: 'serpent', ref: 'grande-serpente-de-fogo', p: { kind: 'firesnake', legend: true }, col: ['#f97316', '#7f1d1d', '#fde047'] },
  { ids: [248, 249, 250], arch: 'tortoise', ref: 'jabuti-dragao-de-pedra', col: ['#65a30d', '#78716c', '#fbbf24'] },
  { ids: [251], arch: 'star', ref: 'constelacao', p: { kind: 'cross' }, col: ['#fef9c3', '#1e3a8a', '#93c5fd'] },
];

const BY_ID = new Map<number, { fam: Family; idx: number }>();
FAMILIES.forEach((f) => f.ids.forEach((id, idx) => BY_ID.set(id, { fam: f, idx })));

export function familyOf(id: number): { fam: Family; idx: number } {
  const hit = BY_ID.get(id);
  if (hit) return hit;
  // reserva: criatura sem família cadastrada vira um bichinho genérico
  const d = getKiboMon(id);
  return { fam: { ids: [id], arch: 'quad', ref: 'bichinho', p: { ears: 'pointy', tail: 'up' }, col: d.palette }, idx: 0 };
}
