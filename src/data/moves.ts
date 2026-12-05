import type { KiboType } from './kibomons';

export interface MoveDef { name: string; type: KiboType; power: number; accuracy: number; desc: string; }
const M = (name: string, type: KiboType, power: number, desc: string): MoveDef => ({ name, type, power, accuracy: 95, desc });
export const MOVES: Record<string, MoveDef> = {
  'Investida': M('Investida', 'Normal', 40, 'Um avanço direto e honesto.'),
  'Arranhão': M('Arranhão', 'Normal', 40, 'Garras rápidas.'),
  'Mordida': M('Mordida', 'Normal', 60, 'Uma mordida que dói de verdade.'),
  'Golpe Rápido': M('Golpe Rápido', 'Normal', 40, 'Sempre acerta primeiro.'),
  'Folha Navalha': M('Folha Navalha', 'Planta', 55, 'Folhas afiadas como navalha.'),
  'Chicote de Vinha': M('Chicote de Vinha', 'Planta', 45, 'Vinhas que estalam no ar.'),
  'Semente Dreno': M('Semente Dreno', 'Planta', 40, 'Drena energia do rival.'),
  'Pó Sonífero': M('Pó Sonífero', 'Planta', 0, 'Faz o rival cochilar.'),
  'Brasa': M('Brasa', 'Fogo', 40, 'Uma brasinha teimosa.'),
  'Lança-Chamas': M('Lança-Chamas', 'Fogo', 90, 'Um jato de fogo que assa tudo.'),
  'Roda de Fogo': M('Roda de Fogo', 'Fogo', 60, 'Gira em chamas.'),
  'Explosão Ígnea': M('Explosão Ígnea', 'Fogo', 110, 'Uma explosão de dar inveja ao vulcão.'),
  "Jato d'Água": M("Jato d'Água", 'Água', 40, 'Um jato gelado e certeiro.'),
  'Bolha Explosiva': M('Bolha Explosiva', 'Água', 65, 'Bolhas que estouram com força.'),
  'Hidro Bomba': M('Hidro Bomba', 'Água', 110, 'Um canhão de água pura.'),
  "Cauda d'Água": M("Cauda d'Água", 'Água', 90, 'Uma cauda que vira onda.'),
  'Choque do Trovão': M('Choque do Trovão', 'Elétrico', 40, 'Um choque que arrepia.'),
  'Relâmpago': M('Relâmpago', 'Elétrico', 90, 'Um raio direto do céu.'),
  'Onda Trovão': M('Onda Trovão', 'Elétrico', 0, 'Paralisa o rival.'),
  'Presa Elétrica': M('Presa Elétrica', 'Elétrico', 65, 'Dentes com eletricidade.'),
  'Pedrada': M('Pedrada', 'Rocha', 50, 'Pedra certeira.'),
  'Lâmina de Rocha': M('Lâmina de Rocha', 'Rocha', 75, 'Lâminas de pedra afiada.'),
  'Avalanche': M('Avalanche', 'Rocha', 60, 'Uma montanha caindo.'),
  'Terremoto': M('Terremoto', 'Terra', 100, 'O chão treme inteiro.'),
  'Escavação': M('Escavação', 'Terra', 80, 'Cava e ataca por baixo.'),
  'Lamaçal': M('Lamaçal', 'Terra', 65, 'Lama que gruda e derruba.'),
  'Areia Cortante': M('Areia Cortante', 'Terra', 55, 'Areia que corta como vidro.'),
  'Neve Cortante': M('Neve Cortante', 'Gelo', 55, 'Flocos afiados.'),
  'Raio de Gelo': M('Raio de Gelo', 'Gelo', 90, 'Um raio que congela tudo.'),
  'Nevasca': M('Nevasca', 'Gelo', 110, 'Uma tempestade de neve.'),
  'Presa de Gelo': M('Presa de Gelo', 'Gelo', 65, 'Mordida congelante.'),
  'Confusão': M('Confusão', 'Psíquico', 50, 'Deixa a mente do rival confusa.'),
  'Onda Psíquica': M('Onda Psíquica', 'Psíquico', 65, 'Uma onda da mente.'),
  'Explosão Mental': M('Explosão Mental', 'Psíquico', 100, 'A mente vira explosão.'),
  'Telecinese': M('Telecinese', 'Psíquico', 60, 'Levanta o rival com a mente.'),
  'Ferrão Venenoso': M('Ferrão Venenoso', 'Venenoso', 40, 'Ferrão com veneno.'),
  'Gosma Ácida': M('Gosma Ácida', 'Venenoso', 40, 'Gosma que corrói.'),
  'Nuvem Tóxica': M('Nuvem Tóxica', 'Venenoso', 65, 'Uma nuvem que ninguém quer respirar.'),
  'Presa Venenosa': M('Presa Venenosa', 'Venenoso', 50, 'Mordida tóxica.'),
  'Mordida Inseto': M('Mordida Inseto', 'Inseto', 60, 'Mordida de inseto faminto.'),
  'Ferrão Duplo': M('Ferrão Duplo', 'Inseto', 50, 'Dois ferrões, dobro de dor.'),
  'Teia Pegajosa': M('Teia Pegajosa', 'Inseto', 0, 'Gruda o rival no chão.'),
  'Asa Cortante': M('Asa Cortante', 'Inseto', 60, 'Asas que cortam o vento.'),
  'Bicada': M('Bicada', 'Voador', 35, 'Bicada rápida.'),
  'Asa de Aço': M('Asa de Aço', 'Voador', 70, 'Asa dura como aço.'),
  'Tornado': M('Tornado', 'Voador', 40, 'Um mini tornado.'),
  'Mergulho Aéreo': M('Mergulho Aéreo', 'Voador', 80, 'Mergulha do céu.'),
  'Soco Dinâmico': M('Soco Dinâmico', 'Lutador', 100, 'Um soco de campeão.'),
  'Chute Giratório': M('Chute Giratório', 'Lutador', 60, 'Chute que gira no ar.'),
  'Golpe Karatê': M('Golpe Karatê', 'Lutador', 50, 'Golpe de mestre.'),
  'Onda Lutadora': M('Onda Lutadora', 'Lutador', 60, 'Onda de energia lutadora.'),
  'Sombra Noturna': M('Sombra Noturna', 'Fantasma', 100, 'A sombra ataca de noite.'),
  'Garra Sombria': M('Garra Sombria', 'Fantasma', 70, 'Garras da escuridão.'),
  'Assombração': M('Assombração', 'Fantasma', 0, 'Assombra o rival.'),
  'Pesadelo': M('Pesadelo', 'Fantasma', 100, 'Um pesadelo vivo.'),
  'Garra de Dragão': M('Garra de Dragão', 'Dragão', 80, 'Garra de dragão antigo.'),
  'Sopro do Dragão': M('Sopro do Dragão', 'Dragão', 60, 'Sopro que queima e congela.'),
  'Fúria Dracônica': M('Fúria Dracônica', 'Dragão', 90, 'Fúria de mil anos.'),
  'Meteoro Dracônico': M('Meteoro Dracônico', 'Dragão', 130, 'Um meteoro com escamas.'),
  'Garra de Metal': M('Garra de Metal', 'Metálico', 50, 'Garra de metal polido.'),
  'Cabeçada de Aço': M('Cabeçada de Aço', 'Metálico', 80, 'Cabeçada de aço puro.'),
  'Bala Metálica': M('Bala Metálica', 'Metálico', 60, 'Bala rápida de metal.'),
  'Escudo de Aço': M('Escudo de Aço', 'Metálico', 0, 'Defesa de aço.'),
  'Brilho Encantado': M('Brilho Encantado', 'Fada', 80, 'Brilho que encanta.'),
  'Voz da Fada': M('Voz da Fada', 'Fada', 60, 'Uma voz que acalma e ataca.'),
  'Pó Mágico': M('Pó Mágico', 'Fada', 50, 'Pó mágico colorido.'),
  'Beijo Fada': M('Beijo Fada', 'Fada', 50, 'Um beijo que confunde.'),
  'Mordida Sombria': M('Mordida Sombria', 'Sombrio', 60, 'Mordida da escuridão.'),
  'Garra Noturna': M('Garra Noturna', 'Sombrio', 70, 'Garra da noite.'),
  'Pulso Sombrio': M('Pulso Sombrio', 'Sombrio', 80, 'Pulso de trevas.'),
  'Emboscada': M('Emboscada', 'Sombrio', 40, 'Ataca de surpresa.'),
  'Raio Cósmico': M('Raio Cósmico', 'Cósmico', 90, 'Raio vindo das estrelas.'),
  'Explosão Estelar': M('Explosão Estelar', 'Cósmico', 120, 'Uma estrela explodindo.'),
  'Pulso Galáctico': M('Pulso Galáctico', 'Cósmico', 80, 'Pulso de galáxia inteira.'),
  'Chuva de Meteoros': M('Chuva de Meteoros', 'Cósmico', 110, 'Chuva de meteoros brilhantes.'),
};
export function getMove(name: string): MoveDef { return MOVES[name] || MOVES['Investida']; }

/** PP máximo de um golpe (referência 3, batalha DS): golpe forte tem pouco PP, golpe fraco tem muito. */
export function maxPP(moveName: string): number {
  const p = getMove(moveName).power;
  if (p === 0) return 20;
  if (p <= 40) return 30;
  if (p <= 60) return 25;
  if (p <= 90) return 15;
  return 10;
}

// Tabela de efetividade simplificada (atacante -> defensor -> multiplicador)
export const TYPE_CHART: Record<string, Record<string, number>> = {
  Planta: { Água: 2, Terra: 2, Rocha: 2, Fogo: 0.5, Planta: 0.5, Voador: 0.5, Venenoso: 0.5, Inseto: 0.5, Dragão: 0.5, Metálico: 0.5 },
  Fogo: { Planta: 2, Gelo: 2, Inseto: 2, Metálico: 2, Fogo: 0.5, Água: 0.5, Rocha: 0.5, Dragão: 0.5 },
  Água: { Fogo: 2, Terra: 2, Rocha: 2, Água: 0.5, Planta: 0.5, Dragão: 0.5 },
  Elétrico: { Água: 2, Voador: 2, Elétrico: 0.5, Planta: 0.5, Dragão: 0.5, Terra: 0 },
  Rocha: { Fogo: 2, Gelo: 2, Voador: 2, Inseto: 2, Lutador: 0.5, Terra: 0.5, Metálico: 0.5 },
  Terra: { Fogo: 2, Elétrico: 2, Venenoso: 2, Rocha: 2, Metálico: 2, Planta: 0.5, Inseto: 0.5, Voador: 0 },
  Gelo: { Planta: 2, Terra: 2, Voador: 2, Dragão: 2, Fogo: 0.5, Água: 0.5, Gelo: 0.5, Metálico: 0.5 },
  Psíquico: { Lutador: 2, Venenoso: 2, Psíquico: 0.5, Metálico: 0.5, Sombrio: 0 },
  Venenoso: { Planta: 2, Fada: 2, Venenoso: 0.5, Terra: 0.5, Rocha: 0.5, Fantasma: 0.5, Metálico: 0 },
  Inseto: { Planta: 2, Psíquico: 2, Sombrio: 2, Fogo: 0.5, Lutador: 0.5, Venenoso: 0.5, Voador: 0.5, Fantasma: 0.5, Metálico: 0.5, Fada: 0.5 },
  Voador: { Planta: 2, Lutador: 2, Inseto: 2, Elétrico: 0.5, Rocha: 0.5, Metálico: 0.5 },
  Normal: { Rocha: 0.5, Metálico: 0.5, Fantasma: 0 },
  Lutador: { Normal: 2, Gelo: 2, Rocha: 2, Sombrio: 2, Metálico: 2, Venenoso: 0.5, Voador: 0.5, Psíquico: 0.5, Inseto: 0.5, Fada: 0.5, Fantasma: 0 },
  Fantasma: { Psíquico: 2, Fantasma: 2, Sombrio: 0.5, Normal: 0 },
  Dragão: { Dragão: 2, Metálico: 0.5, Fada: 0 },
  Metálico: { Gelo: 2, Rocha: 2, Fada: 2, Fogo: 0.5, Água: 0.5, Elétrico: 0.5, Metálico: 0.5 },
  Fada: { Lutador: 2, Dragão: 2, Sombrio: 2, Fogo: 0.5, Venenoso: 0.5, Metálico: 0.5 },
  Sombrio: { Psíquico: 2, Fantasma: 2, Lutador: 0.5, Sombrio: 0.5, Fada: 0.5 },
  Cósmico: { Psíquico: 2, Dragão: 2, Sombrio: 2, Metálico: 0.5, Cósmico: 0.5 },
};
export function effectiveness(moveType: KiboType, defenderTypes: KiboType[]): number {
  let m = 1;
  for (const d of defenderTypes) { m *= TYPE_CHART[moveType]?.[d] ?? 1; }
  return m;
}
export const TYPE_COLORS: Record<string, string> = {
  Planta: '#4ade80', Fogo: '#f97316', Água: '#38bdf8', Elétrico: '#facc15', Rocha: '#a8a29e', Terra: '#d97706', Gelo: '#7dd3fc', Psíquico: '#f472b6', Venenoso: '#a855f7', Inseto: '#a3e635', Voador: '#818cf8', Normal: '#a3a3a3', Lutador: '#ef4444', Fantasma: '#8b5cf6', Dragão: '#6366f1', Metálico: '#94a3b8', Fada: '#f9a8d4', Sombrio: '#475569', Cósmico: '#e879f9',
};
