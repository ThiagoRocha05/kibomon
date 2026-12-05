// Criação de personagem do KiboMon, inspirada no Espelho Falante do Luzaria.
// Menino ou menina, 7 penteados, cores de cabelo, pele, olhos e roupa. Tudo em pt-BR.
export type Gender = 'menino' | 'menina';

export interface Appearance {
  gender: Gender;
  name: string;
  hairStyle: number; // 0..6
  hairColor: string; // hex
  skin: string; // hex
  eyeColor: string; // hex
  outfit: number; // 0..5
  outfitColor: string; // hex
}

export const HAIR_STYLES: { name: string; desc: string }[] = [
  { name: 'Espetado', desc: 'Cabelo em pé, cheio de energia!' },
  { name: 'Liso Curto', desc: 'Prático, para correr sem parar.' },
  { name: 'Maria Chiquinha', desc: 'Dois coques fofos nas laterais.' },
  { name: 'Rabo de Cavalo', desc: 'Preso atrás, pronto para a aventura.' },
  { name: 'Cacheado Fofo', desc: 'Cachinhos que balançam ao andar.' },
  { name: 'Moicano Radical', desc: 'Um moicano para quem não tem medo de nada.' },
  { name: 'Tranças', desc: 'Tranças compridas e cheias de estilo.' },
];

export const HAIR_COLORS: { name: string; hex: string }[] = [
  { name: 'Preto Noite', hex: '#1f2937' },
  { name: 'Castanho', hex: '#7c4a21' },
  { name: 'Loiro Sol', hex: '#facc15' },
  { name: 'Ruivo Fogo', hex: '#ea580c' },
  { name: 'Azul Mar', hex: '#2563eb' },
  { name: 'Rosa Chiclete', hex: '#ec4899' },
  { name: 'Verde Folha', hex: '#16a34a' },
  { name: 'Roxo Mágico', hex: '#7c3aed' },
];

export const SKIN_TONES: { name: string; hex: string }[] = [
  { name: 'Clara', hex: '#ffdbac' },
  { name: 'Bege', hex: '#f2c89b' },
  { name: 'Morena Clara', hex: '#e0ac69' },
  { name: 'Morena', hex: '#c68642' },
  { name: 'Escura', hex: '#8d5524' },
];

export const EYE_COLORS: { name: string; hex: string }[] = [
  { name: 'Castanho', hex: '#7c4a21' },
  { name: 'Azul Céu', hex: '#2563eb' },
  { name: 'Verde Floresta', hex: '#16a34a' },
  { name: 'Preto Brilho', hex: '#111827' },
  { name: 'Mel', hex: '#b45309' },
  { name: 'Violeta', hex: '#7c3aed' },
];

export const OUTFITS: { name: string; desc: string }[] = [
  { name: 'Aventureiro', desc: 'Jaqueta de explorador com bolso para KiboOrbes.' },
  { name: 'Explorador da Floresta', desc: 'Verde musgo, para sumir no meio das árvores.' },
  { name: 'Atleta Veloz', desc: 'Roupa leve para correr atrás de KiboMon raro.' },
  { name: 'Estrela Pop', desc: 'Brilho e estilo para quem é o centro das atenções.' },
  { name: 'Herói de Capa', desc: 'Uma capa que balança ao vento. Muito heróico!' },
  { name: 'Cientista Mirim', desc: 'Jaleco branco, para estudar os KiboMons.' },
];

export const OUTFIT_COLORS: { name: string; hex: string }[] = [
  { name: 'Verde-Limão', hex: '#84cc16' },
  { name: 'Azul Kibo', hex: '#0ea5e9' },
  { name: 'Vermelho Brasa', hex: '#dc2626' },
  { name: 'Rosa Flor', hex: '#ec4899' },
  { name: 'Roxo Noite', hex: '#7c3aed' },
  { name: 'Amarelo Sol', hex: '#eab308' },
  { name: 'Laranja Pôr do Sol', hex: '#ea580c' },
  { name: 'Ciano Lagoa', hex: '#06b6d4' },
];

export const NAME_SUGGESTIONS = ['Kibo', 'Luna', 'Theo', 'Maya', 'Davi', 'Nina', 'Leo', 'Lia', 'Rafa', 'Bela'];

export function defaultAppearance(): Appearance {
  return {
    gender: 'menino', name: 'Kibo', hairStyle: 1, hairColor: '#1f2937',
    skin: '#f2c89b', eyeColor: '#2563eb', outfit: 0, outfitColor: '#84cc16',
  };
}

export function sanitizeAppearance(a: Partial<Appearance> | null | undefined): Appearance {
  const d = defaultAppearance();
  if (!a) return d;
  return {
    gender: a.gender === 'menina' ? 'menina' : 'menino',
    name: (a.name || d.name).trim().slice(0, 12) || d.name,
    hairStyle: Math.min(6, Math.max(0, a.hairStyle ?? d.hairStyle)),
    hairColor: a.hairColor || d.hairColor,
    skin: a.skin || d.skin,
    eyeColor: a.eyeColor || d.eyeColor,
    outfit: Math.min(5, Math.max(0, a.outfit ?? d.outfit)),
    outfitColor: a.outfitColor || d.outfitColor,
  };
}

export function describeAppearance(a: Appearance): string {
  const hair = HAIR_STYLES[a.hairStyle]?.name || 'Liso Curto';
  const hairColor = HAIR_COLORS.find(c => c.hex === a.hairColor)?.name || 'escuro';
  const outfit = OUTFITS[a.outfit]?.name || 'Aventureiro';
  const outfitColor = OUTFIT_COLORS.find(c => c.hex === a.outfitColor)?.name || 'verde';
  const who = a.gender === 'menina' ? 'uma treinadora' : 'um treinador';
  return `${a.name} é ${who} de cabelo ${hair} ${hairColor}, vestindo roupa de ${outfit} ${outfitColor}.`;
}
