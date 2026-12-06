// KiboDex da Região 2: #153 a #251. 99 criaturas 100% originais, inspiradas na fauna,
// no folclore e nas paisagens do Brasil (Amazônia, Cerrado, Pantanal, Paraty, Bahia,
// Vale do Aço, Serra da Mantiqueira e Foz do Iguaçu). Nada aqui vem de outra franquia.
// Os dados de cada criatura saem de uma tabela compacta (nome, tipo, habitat, texto),
// e os números (status, golpes, paleta, evolução) são calculados por regra, de forma
// determinística, para o balanceamento ficar previsível.
import type { KiboType, KiboMonDef } from './kibomons';
import { TYPE_COLORS, MOVES } from './moves';

type Spec = { names: string[]; types: KiboType[]; habitat: string; flavor: string; tail: string };

export const R2_HABITATS = {
  AM: 'Floresta Verde — Amazônia',
  DF: 'Cidade das Nuvens — Brasília',
  PT: 'Pantanal Dourado',
  PY: 'Cidade das Lendas — Paraty',
  BA: 'Cidade da Capoeira — Salvador',
  VR: 'Cidade do Aço — Volta Redonda',
  CJ: 'Neblina — Campos do Jordão',
  FZ: 'Cidade das Cataratas — Foz do Iguaçu',
} as const;
const H = R2_HABITATS;

const SPECS: Spec[] = [
  // ---- Trios (3 estágios) ----
  { names: ['Mataclo', 'Matabrax', 'Matagigante'], types: ['Inseto', 'Planta'], habitat: H.AM, flavor: 'Um besouro de folhas que mastiga a mata e devolve flores a cada pegada.', tail: 'Ninguém planta tanta floresta quanto ele.' },
  { names: ['Cipoinho', 'Cipoleto', 'Cipodrax'], types: ['Planta'], habitat: H.AM, flavor: 'Um cipó vivo que se enrola na perna dos curiosos só para brincar de pique.', tail: 'Nas árvores mais altas, ele já alcança o céu.' },
  { names: ['Piranhinha', 'Piranhosa', 'Piranharex'], types: ['Água', 'Sombrio'], habitat: H.AM, flavor: 'Uma peixinha de dentes afiados e olhar de quem planejou tudo.', tail: 'Quando ela sorri no rio, os outros peixes sumem.' },
  { names: ['Arapinha', 'Arapão', 'Araraúna'], types: ['Voador', 'Fogo'], habitat: H.AM, flavor: 'Uma arara de penas que acendem como brasa quando ela fica animada.', tail: 'O voo dela pinta o pôr do sol de vermelho.' },
  { names: ['Tucanito', 'Tucanão', 'Tucanarex'], types: ['Voador', 'Normal'], habitat: H.AM, flavor: 'Um tucano de bico enorme que guarda frutas e segredos lá dentro.', tail: 'O bico serve de trombeta, de colher e de escudo.' },
  { names: ['Vagalumim', 'Vagalumão', 'Vagalumax'], types: ['Inseto', 'Elétrico'], habitat: H.AM, flavor: 'Um vagalume que pisca em código para avisar que a noite chegou.', tail: 'Quando milhares piscam juntos, a mata inteira vira cidade iluminada.' },
  { names: ['Nimbinho', 'Nimbus', 'Nimbarão'], types: ['Voador'], habitat: H.DF, flavor: 'Uma nuvenzinha de bolso que chove só quando está triste.', tail: 'Ela carrega o céu de Brasília nas costas.' },
  { names: ['Rajadinha', 'Rajadão', 'Rajadarex'], types: ['Voador', 'Dragão'], habitat: H.DF, flavor: 'Um redemoinho miúdo que persegue pipas e devolve para os donos.', tail: 'O rugido dele é o vento que varre o planalto.' },
  { names: ['Cerradinho', 'Cerradão', 'Cerradrax'], types: ['Terra', 'Planta'], habitat: H.DF, flavor: 'Um bichinho de casca retorcida que aguenta seca e fogo sem reclamar.', tail: 'Suas raízes chegam mais fundo do que qualquer poço.' },
  { names: ['Jacarezinho', 'Jacarão', 'Jacarex'], types: ['Água', 'Dragão'], habitat: H.PT, flavor: 'Um jacaré pequeno que treina a cara de bravo no espelho d’água.', tail: 'Dizem que o rei do pantanal é ele, e ninguém discute.' },
  { names: ['Onçalinha', 'Onçarão', 'Onçarax'], types: ['Normal', 'Sombrio'], habitat: H.PT, flavor: 'Uma onça mirim que anda sem fazer barulho e dorme em qualquer galho.', tail: 'Quando ela ruge, o pantanal inteiro segura a respiração.' },
  { names: ['Preguicinha', 'Preguiçoso', 'Preguiçarex'], types: ['Normal', 'Planta'], habitat: H.PT, flavor: 'Uma preguiça que leva três dias para terminar um bocejo.', tail: 'Ela nunca perde uma luta porque nunca começa com pressa.' },
  { names: ['Gingado', 'Gingadão', 'Gingamestre'], types: ['Lutador'], habitat: H.BA, flavor: 'Um lutador mirim que dança em volta do rival até ele ficar tonto.', tail: 'Seus golpes parecem dança, e doem como trovão.' },
  { names: ['Berimbinho', 'Berimbão', 'Berimbarex'], types: ['Lutador', 'Fada'], habitat: H.BA, flavor: 'Um bicho de arco e cabaça que toca uma música capaz de acalmar briga.', tail: 'Quando ele toca, até o vento entra na roda.' },
  { names: ['Rebitinho', 'Rebitão', 'Rebitarex'], types: ['Metálico'], habitat: H.VR, flavor: 'Um parafuso vivo que aperta tudo o que encontra, até a mão de quem pega.', tail: 'Nenhuma ponte da cidade cai enquanto ele estiver de guarda.' },
  { names: ['Engrenim', 'Engrenão', 'Engrenax'], types: ['Metálico', 'Elétrico'], habitat: H.VR, flavor: 'Uma engrenagem que gira sozinha e solta faíscas quando alguém a elogia.', tail: 'Dentro dele, a cidade inteira cabe em movimento.' },
  { names: ['Farolim', 'Farolão', 'Farolax'], types: ['Elétrico', 'Metálico'], habitat: H.VR, flavor: 'Um farolzinho de aço que ilumina a estrada para quem está perdido.', tail: 'O feixe dele atravessa a neblina mais espessa.' },
  { names: ['Geadinha', 'Geadão', 'Geadrax'], types: ['Gelo'], habitat: H.CJ, flavor: 'Uma bolinha de geada que pinta a vidraça de madrugada.', tail: 'Onde ele dorme, o inverno chega mais cedo.' },
  { names: ['Cristalim', 'Cristalão', 'Cristalarx'], types: ['Rocha', 'Gelo'], habitat: H.CJ, flavor: 'Um cristal que brilha mais quando alguém sorri para ele.', tail: 'Dentro dele cabe um arco-íris congelado.' },
  { names: ['Quedinha', 'Quedão', 'Quedarax'], types: ['Água', 'Dragão'], habitat: H.FZ, flavor: 'Uma gota que sonha em ser cachoeira e já faz um barulhão.', tail: 'Quando ele salta, a névoa vira arco-íris.' },
  { names: ['Serpentim', 'Serpentão', 'Serpentrax'], types: ['Dragão'], habitat: H.FZ, flavor: 'Uma serpentinha de escamas azuis que desliza entre as pedras molhadas.', tail: 'Seu corpo desce a queda d’água como um raio azul.' },
  { names: ['Candeim', 'Candeão', 'Candearex'], types: ['Fogo', 'Fantasma'], habitat: H.PY, flavor: 'Uma velinha sorridente que ilumina os casarões antigos de madrugada.', tail: 'A chama dele só se apaga se o dono desistir.' },
  // ---- Duos (2 estágios) ----
  { names: ['Tuiuzinho', 'Tuiuzão'], types: ['Voador', 'Água'], habitat: H.PT, flavor: 'Uma ave de pescoço longo que pesca em pé, sem molhar o sapato.', tail: 'A pose dele é de estátua, e o bote é de raio.' },
  { names: ['Tamanduim', 'Tamanduão'], types: ['Normal', 'Terra'], habitat: H.PT, flavor: 'Um tamanduá curioso que cheira o mundo todo com o focinho comprido.', tail: 'O abraço dele é carinhoso e firme demais.' },
  { names: ['Boitatinha', 'Boitatão'], types: ['Fogo', 'Fantasma'], habitat: H.PY, flavor: 'Uma cobrinha de fogo azul das lendas, que brilha nos campos à noite.', tail: 'O olhar de fogo guia quem se perdeu na estrada.' },
  { names: ['Lobisinho', 'Lobisomão'], types: ['Fantasma', 'Sombrio'], habitat: H.PY, flavor: 'Um lobinho que só aparece em noite de lua cheia e morre de vergonha de aparecer.', tail: 'Quando uiva, a lua desce um pouquinho.' },
  { names: ['Curupirinha', 'Curupirão'], types: ['Planta', 'Fantasma'], habitat: H.PY, flavor: 'Uma criaturinha de pés virados para trás, que confunde quem tenta seguir.', tail: 'Quem respeita a mata ganha o caminho de volta.' },
  { names: ['Axezinho', 'Axeron'], types: ['Fada', 'Lutador'], habitat: H.BA, flavor: 'Uma fadinha de fitas coloridas que abençoa quem sai de casa.', tail: 'O sorriso dele vale por mil proteções.' },
  { names: ['Coralito', 'Coralão'], types: ['Água', 'Fada'], habitat: H.BA, flavor: 'Um coral que canta baixinho nas marés de Salvador.', tail: 'Os peixes fazem fila para dormir ao lado dele.' },
  { names: ['Forjinha', 'Forjão'], types: ['Metálico', 'Fogo'], habitat: H.VR, flavor: 'Uma faísca de siderúrgica que sonha em virar espada.', tail: 'O martelo dele nunca erra o prego.' },
  { names: ['Soldadim', 'Soldadão'], types: ['Metálico', 'Lutador'], habitat: H.VR, flavor: 'Um bichinho de armadura que bate continência até para borboleta.', tail: 'Ninguém passa pelo portão enquanto ele estiver de plantão.' },
  { names: ['Pinheirinho', 'Pinheirão'], types: ['Planta', 'Gelo'], habitat: H.CJ, flavor: 'Um pinheirinho que usa gorro de neve o ano inteiro.', tail: 'Na noite de inverno, ele vira árvore de luz.' },
  { names: ['Flocim', 'Flocão'], types: ['Gelo', 'Fada'], habitat: H.CJ, flavor: 'Um floco de neve que dança sem pressa antes de pousar.', tail: 'Cada passo dele cobre o chão de cristal.' },
  { names: ['Orquidinha', 'Orquidão'], types: ['Planta', 'Fada'], habitat: H.AM, flavor: 'Uma orquídea tímida que só abre para quem fala baixinho.', tail: 'O perfume dela faz até guerreiro sentar para ouvir.' },
  { names: ['Mirinho', 'Mirão'], types: ['Psíquico'], habitat: H.DF, flavor: 'Um bichinho de olhar sereno que adivinha o próximo passo do rival.', tail: 'Seu olhar enxerga a cidade inteira de uma vez.' },
];

// ---- Solos: trio lendário, linha pseudolendária e mítico ----
const LEGEND_TRIO: { name: string; types: KiboType[]; habitat: string; desc: string }[] = [
  { name: 'Iaravelle', types: ['Água', 'Fada'], habitat: 'Cachoeira Perdida', desc: 'A senhora das águas. Dizem que a voz dela faz o rio parar para ouvir.' },
  { name: 'Caaporan', types: ['Planta', 'Fantasma'], habitat: 'Mata Encantada', desc: 'O guardião da floresta que monta um porco do mato de fogo verde e protege a mata.' },
  { name: 'Boitatan', types: ['Fogo', 'Dragão'], habitat: 'Campo do Fogo Azul', desc: 'A grande serpente de fogo, que queima só quem desrespeita a natureza.' },
];
const PSEUDO: string[] = ['Itaquim', 'Itaquão', 'Itaquarex'];
const MYTHIC = { name: 'Cruzeiro', types: ['Cósmico', 'Fada'] as KiboType[], habitat: 'Céu do Sul', desc: 'Cinco estrelas que andam juntas pelo céu do sul. Só aparece para quem completou a Liga Suprema.' };

// ---------- regras de números ----------
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h); };
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const hex2 = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
function mixHex(a: string, b: string, k: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map(i => hex2(p(a, i) * (1 - k) + p(b, i) * k)).join('');
}
function paletteFor(name: string, types: KiboType[]): [string, string, string] {
  const base = TYPE_COLORS[types[0]] || '#9ca3af';
  const second = types[1] ? (TYPE_COLORS[types[1]] || base) : base;
  const v = (hash(name) % 20) / 100;
  const main = mixHex(base, second, 0.18 + v);
  return [main, mixHex(main, '#0b0a14', 0.62), mixHex(main, '#ffffff', 0.5)];
}
const TILT: Partial<Record<KiboType, Partial<Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>>>> = {
  Lutador: { atk: 12, def: 4, spa: -8 }, Metálico: { def: 14, spd: 6, spe: -8 }, Voador: { spe: 12, def: -4 },
  Elétrico: { spe: 8, spa: 8, def: -4 }, Gelo: { spa: 6, spd: 4, def: -2 }, Fantasma: { spa: 8, spe: 4, hp: -4 },
  Dragão: { atk: 6, spa: 6, hp: 6 }, Psíquico: { spa: 12, spd: 6, def: -6 }, Rocha: { def: 12, atk: 4, spe: -10 },
  Terra: { atk: 8, def: 6, spe: -4 }, Normal: { hp: 8 }, Inseto: { spe: 6, atk: 4, hp: -4 }, Fada: { spd: 10, spa: 4 },
  Sombrio: { atk: 8, spe: 6, def: -4 }, Planta: { hp: 6, spd: 4 }, Fogo: { atk: 6, spa: 6 }, Água: { hp: 4, spd: 6 },
  Venenoso: { spa: 4, def: 2 }, Cósmico: { spa: 14, spd: 8 },
};
function statsFor(name: string, types: KiboType[], base: number): KiboMonDef['stats'] {
  const s = { hp: base, atk: base, def: base, spa: base, spd: base, spe: base };
  types.forEach((t, i) => { const tl = TILT[t]; if (!tl) return; (Object.keys(tl) as (keyof typeof s)[]).forEach(k => { s[k] += Math.round((tl[k] || 0) * (i === 0 ? 1 : 0.5)); }); });
  const h = hash(name);
  (Object.keys(s) as (keyof typeof s)[]).forEach((k, i) => { s[k] = clamp(s[k] + ((h >> (i * 3)) % 9) - 4, 20, 150); });
  return s;
}
const MOVES_BY_TYPE: Record<string, { name: string; power: number }[]> = {};
Object.values(MOVES).forEach(m => { (MOVES_BY_TYPE[m.type] ||= []).push({ name: m.name, power: m.power }); });
Object.values(MOVES_BY_TYPE).forEach(arr => arr.sort((a, b) => (a.power || 35) - (b.power || 35)));
function movesFor(types: KiboType[], stage: number, boss: boolean): { level: number; move: string }[] {
  const out: { level: number; move: string }[] = [{ level: 1, move: 'Investida' }];
  const p1 = (MOVES_BY_TYPE[types[0]] || []).filter(m => m.power > 0);
  const p2 = types[1] ? (MOVES_BY_TYPE[types[1]] || []).filter(m => m.power > 0) : [];
  const pick = (arr: { name: string; power: number }[], q: number) => arr[Math.min(arr.length - 1, Math.floor(q * arr.length))]?.name;
  const plan: [number, string | undefined][] = [
    [8, pick(p1, 0.0)], [16, pick(p2.length ? p2 : p1, 0.3)], [26, pick(p1, 0.55)], [38, pick(p2.length ? p2 : p1, 0.8)], [boss ? 46 : 52, pick(p1, 1)],
  ];
  const seen = new Set<string>(['Investida']);
  plan.forEach(([lv, mv]) => { if (mv && !seen.has(mv)) { seen.add(mv); out.push({ level: lv - (3 - stage) * 2, move: mv }); } });
  return out;
}

// ---------- montagem ----------
const LIST: KiboMonDef[] = [];
const IDX: Record<string, number> = {};
let nextId = 153;
function push(def: Omit<KiboMonDef, 'id'>) { const id = nextId++; IDX[def.name] = id; LIST.push({ id, ...def } as KiboMonDef); return id; }

SPECS.forEach(sp => {
  const n = sp.names.length;
  const baseStat = n === 3 ? [42, 62, 82] : [48, 74];
  const startId = nextId;
  sp.names.forEach((name, i) => {
    const stage = i + 1;
    const evo = i < n - 1 ? { to: startId + i + 1, level: i === 0 ? (n === 3 ? 34 : 38) : 50, method: `Nível ${i === 0 ? (n === 3 ? 34 : 38) : 50}` } : undefined;
    const description = i === 0 ? `${sp.flavor} ${sp.tail}` : `${sp.names[i - 1]} evoluiu e ficou mais forte. ${sp.tail}`;
    const def: Omit<KiboMonDef, 'id'> = { name, types: sp.types, stage, habitat: sp.habitat, description, palette: paletteFor(name, sp.types), stats: statsFor(name, sp.types, baseStat[i]), moves: movesFor(sp.types, stage, false), ...(evo ? { evolution: evo } : {}) } as Omit<KiboMonDef, 'id'>;
    push(def);
  });
});
LEGEND_TRIO.forEach(l => push({ name: l.name, types: l.types, stage: 3, habitat: l.habitat, description: l.desc, palette: paletteFor(l.name, l.types), stats: statsFor(l.name, l.types, 100), moves: movesFor(l.types, 3, true) } as Omit<KiboMonDef, 'id'>));
{
  const startId = nextId;
  PSEUDO.forEach((name, i) => {
    const types: KiboType[] = ['Dragão', 'Rocha'];
    const evo = i < 2 ? { to: startId + i + 1, level: i === 0 ? 40 : 60, method: `Nível ${i === 0 ? 40 : 60}` } : undefined;
    push({ name, types, stage: i + 1, habitat: 'Pico das Pedras Antigas', description: i === 0 ? 'Um filhote de pedra e escama que rola montanha abaixo só para ouvir o eco.' : i === 1 ? 'Itaquim cresceu e virou muralha de pedra viva. Ninguém empurra ele do lugar.' : 'A forma final: um dragão de pedra que carrega uma montanha nas costas e a faz parecer leve.', palette: paletteFor(name, types), stats: statsFor(name, types, [56, 78, 96][i]), moves: movesFor(types, i + 1, i === 2), ...(evo ? { evolution: evo } : {}) } as Omit<KiboMonDef, 'id'>);
  });
}
push({ name: MYTHIC.name, types: MYTHIC.types, stage: 3, habitat: MYTHIC.habitat, description: MYTHIC.desc, palette: paletteFor(MYTHIC.name, MYTHIC.types), stats: statsFor(MYTHIC.name, MYTHIC.types, 105), moves: movesFor(MYTHIC.types, 3, true) } as Omit<KiboMonDef, 'id'>);

if (LIST.length !== 99 || nextId !== 252) throw new Error(`KiboDex R2 inconsistente: ${LIST.length} criaturas, próximo id ${nextId}`);

export const KIBOMONS_R2: KiboMonDef[] = LIST;
/** id de uma criatura da Região 2 pelo nome (para tabelas de encontro e times de líderes). */
export function kid(name: string): number { const id = IDX[name]; if (!id) throw new Error(`Criatura da Região 2 não existe: ${name}`); return id; }
