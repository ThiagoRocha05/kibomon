// Mundo de KiboMon: cidades, ginásios, líderes, quests e história. Tudo original.
// Geografia leve e estilizada: a jornada começa em Madureira, na Rua Firmino Fragoso,
// passa por Oswaldo Cruz e Méier, e depois viaja pelo Brasil: São Paulo, Minas Gerais,
// Nordeste e Rio Grande do Sul, até a Liga no Maracanã. Os ids e a estrutura não mudam.
export interface GymDef { id: number; city: string; leader: string; type: string; badge: string; badgeDesc: string; hm: string; team: { id: number; level: number }[]; puzzle: string; leaderQuote: string; }
export interface CityDef { id: string; name: string; desc: string; hint: string; wild: { id: number; min: number; max: number }[]; }
export interface QuestDef { id: string; title: string; desc: string; reward: string; main: boolean; done: boolean; }

export const CITIES: CityDef[] = [
  { id: 'vila-aurora', name: 'Madureira — Rua Firmino Fragoso', desc: 'A rua onde tudo começa: a casa do jogador, o quarto e o Laboratório do Professor Cedro, na Vila Aurora, em Madureira, Rio de Janeiro.', hint: 'Fale com sua mãe e vá ao Laboratório do Professor Cedro.', wild: [{ id: 10, min: 2, max: 4 }, { id: 13, min: 2, max: 3 }] },
  { id: 'cidade-pedra', name: 'Cascadura — Cidade Pedra', desc: 'Casas de pedra e um ginásio esculpido na pedreira de Cascadura, vizinha de Madureira.', hint: 'Desafie o Ginásio de Rocha e corte os arbustos do caminho.', wild: [{ id: 16, min: 5, max: 7 }, { id: 19, min: 5, max: 8 }] },
  { id: 'cidade-cascata', name: 'Parque Madureira — Cidade Cascata', desc: 'O Parque Madureira com seu lago, suas cascatas cristalinas e muita grama alta para treinar.', hint: 'O Líder de Água espera atrás das quedas do parque.', wild: [{ id: 22, min: 8, max: 11 }, { id: 25, min: 8, max: 10 }] },
  { id: 'cidade-relampago', name: 'Estação Madureira — Cidade Relâmpago', desc: 'A Estação Madureira: trilhos, trens e um ginásio que zune de eletricidade.', hint: 'Cuidado com os pisos elétricos do ginásio da estação.', wild: [{ id: 28, min: 12, max: 15 }, { id: 31, min: 12, max: 14 }] },
  { id: 'cidade-prisma', name: 'Mercadão de Madureira — Cidade Prisma', desc: 'O Mercadão de Madureira: barracas coloridas que refletem o arco-íris o dia inteiro.', hint: 'O Ginásio Prisma é um labirinto de espelhos entre as barracas.', wild: [{ id: 34, min: 16, max: 19 }, { id: 37, min: 16, max: 18 }] },
  { id: 'cidade-toxica', name: 'Cidade Vapor — São Paulo (SP)', desc: 'A cidade industrial de São Paulo que aprendeu a respirar de novo, entre chaminés e trens.', hint: 'Use máscara no ginásio. Brincadeira. Ou não.', wild: [{ id: 40, min: 20, max: 23 }, { id: 43, min: 20, max: 22 }] },
  { id: 'cidade-mente', name: 'Cidade do Ouro — Minas Gerais (MG)', desc: 'Uma cidade mineira silenciosa, cheia de ladeiras, relógios e espelhos, com cheiro de pão de queijo.', hint: 'O Líder Psíquico lê pensamentos. Pense em coisas boas.', wild: [{ id: 46, min: 25, max: 28 }, { id: 49, min: 25, max: 27 }] },
  { id: 'cidade-vulcao', name: 'Cidade Brasa do Sertão — Nordeste', desc: 'O sertão nordestino: sol forte, forró e um vulcão adormecido que ronca de vez em quando.', hint: 'O ginásio é quente. Leve água. E coragem.', wild: [{ id: 52, min: 30, max: 33 }, { id: 55, min: 30, max: 32 }] },
  { id: 'cidade-terra', name: 'Cidade do Pampa — Rio Grande do Sul (RS)', desc: 'A última cidade antes da Liga. Terra vermelha, chimarrão e coração forte de gaúcho.', hint: 'Última insígnia. Depois, a Estrada da Vitória até o Maracanã.', wild: [{ id: 58, min: 35, max: 38 }, { id: 61, min: 35, max: 37 }] },
];

export const GYMS: GymDef[] = [
  { id: 1, city: 'Cascadura — Cidade Pedra', leader: 'Rui Pedregulho', type: 'Rocha', badge: 'Insígnia Rocha', badgeDesc: 'Prova que você é sólido como pedra.', hm: 'Cortar', team: [{ id: 16, level: 12 }, { id: 19, level: 14 }], puzzle: 'Empurre as pedras para abrir o caminho até o líder.', leaderQuote: 'Pedra não desiste. Pedra espera. E quando cai, cai com tudo!' },
  { id: 2, city: 'Parque Madureira — Cidade Cascata', leader: 'Marina Cascata', type: 'Água', badge: 'Insígnia Cascata', badgeDesc: 'Fluindo como a água, nada te segura.', hm: 'Surfar', team: [{ id: 22, level: 18 }, { id: 25, level: 20 }], puzzle: 'Atravesse as quedas pisando nas pedras certas.', leaderQuote: 'A água sempre encontra um caminho. Você também vai encontrar o seu.' },
  { id: 3, city: 'Estação Madureira — Cidade Relâmpago', leader: 'Faísca Volt', type: 'Elétrico', badge: 'Insígnia Relâmpago', badgeDesc: 'Rápido como um raio.', hm: 'Iluminar', team: [{ id: 28, level: 22 }, { id: 31, level: 24 }], puzzle: 'Desligue os interruptores na ordem certa.', leaderQuote: 'Zzzt! Se você piscar, já perdeu!' },
  { id: 4, city: 'Mercadão de Madureira — Cidade Prisma', leader: 'Íris do Mercadão', type: 'Planta', badge: 'Insígnia Prisma', badgeDesc: 'Todas as cores em uma só luz.', hm: 'Voar', team: [{ id: 34, level: 26 }, { id: 37, level: 28 }], puzzle: 'Espelhos! Siga o reflexo certo.', leaderQuote: 'Cada cor é um caminho. Escolha a sua com o coração.' },
  { id: 5, city: 'Cidade Vapor — São Paulo (SP)', leader: 'Vera Vapor', type: 'Venenoso', badge: 'Insígnia Tóxica', badgeDesc: 'Até o veneno pode virar remédio.', hm: 'Empurrar', team: [{ id: 40, level: 30 }, { id: 43, level: 32 }], puzzle: 'Ventile os canos de gás antes de avançar.', leaderQuote: 'Cuidado onde pisa, pequeno. Aqui até o ar morde.' },
  { id: 6, city: 'Cidade do Ouro — Minas Gerais (MG)', leader: 'Sábio Onírico do Ouro', type: 'Psíquico', badge: 'Insígnia Psíquica', badgeDesc: 'A mente é o maior poder.', hm: 'Iluminar II', team: [{ id: 46, level: 34 }, { id: 49, level: 36 }], puzzle: 'Teletransporte! Ache a plataforma certa.', leaderQuote: 'Eu já sabia que você viria. E sei que você vai vencer.' },
  { id: 7, city: 'Cidade Brasa do Sertão — Nordeste', leader: 'Brasa do Sertão', type: 'Fogo', badge: 'Insígnia Vulcão', badgeDesc: 'O fogo que não se apaga.', hm: 'Surfar II', team: [{ id: 52, level: 38 }, { id: 55, level: 40 }], puzzle: 'Atravesse a lava pelas pontes de pedra.', leaderQuote: 'HA! Queime comigo ou derreta tentando!' },
  { id: 8, city: 'Cidade do Pampa — Rio Grande do Sul (RS)', leader: 'Gaia do Pampa', type: 'Terra', badge: 'Insígnia Terra', badgeDesc: 'Firme como a terra sob seus pés.', hm: 'Voar II', team: [{ id: 58, level: 42 }, { id: 61, level: 44 }], puzzle: 'O chão se move! Decore o caminho.', leaderQuote: 'A terra guarda os pés de quem tem coragem de andar.' },
];

export const ELITE_FOUR = [
  { name: 'Lara Nevasca', type: 'Gelo', team: [{ id: 144, level: 55 }, { id: 70, level: 53 }] },
  { name: 'Mestre Kaito', type: 'Lutador', team: [{ id: 73, level: 56 }, { id: 76, level: 54 }] },
  { name: 'Sombra Noctis', type: 'Fantasma', team: [{ id: 79, level: 57 }, { id: 82, level: 55 }] },
  { name: 'Rainha Dracônia', type: 'Dragão', team: [{ id: 148, level: 58 }, { id: 85, level: 56 }] },
];
export const CHAMPION = { name: 'Álvaro, o Campeão do Maracanã', team: [{ id: 149, level: 62 }, { id: 150, level: 60 }, { id: 9, level: 58 }] };

export const QUESTS: QuestDef[] = [
  { id: 'q1', title: 'O começo de tudo', desc: 'Acorde no seu quarto na Rua Firmino Fragoso, em Madureira, fale com sua mãe e encontre o Professor Cedro no Laboratório.', reward: 'KiboOrbe x5', main: true, done: false },
  { id: 'q2', title: 'Escolha seu parceiro', desc: 'Escolha um dos 3 KiboMons iniciais sobre a mesa do laboratório.', reward: 'Seu primeiro KiboMon', main: true, done: false },
  { id: 'q3', title: 'A primeira batalha', desc: 'Vença seu Rival, Caio, dentro do laboratório.', reward: 'Poção x3', main: true, done: false },
  { id: 'q4', title: 'Floresta de Musgo do Parque', desc: 'Atravesse a floresta do Parque Madureira e chegue a Cascadura.', reward: 'Antídoto x3', main: true, done: false },
  { id: 'q5', title: 'As 8 insígnias', desc: 'Vença os 8 Líderes de Ginásio, de Cascadura ao Pampa, e colecione as insígnias.', reward: 'Acesso à Liga', main: true, done: false },
  { id: 'q6', title: 'A Equipe Eclipse', desc: 'Impeça a Equipe Eclipse de acordar os Guardiões Lendários na Torre dos Ecos, no Viaduto de Madureira.', reward: 'Flauta Mágica', main: true, done: false },
  { id: 'q7', title: 'A Usina de Vaz Lobo', desc: 'Investigue a Usina Abandonada de Vaz Lobo e resgate os KiboMons presos.', reward: 'Pedra do Trovão', main: true, done: false },
  { id: 'q8', title: 'A Estrada da Vitória', desc: 'Atravesse a Estrada do Portela, vença a Elite dos 4 e o Campeão no Maracanã.', reward: 'Título de Campeão', main: true, done: false },
  { id: 'q9', title: 'O gigante adormecido', desc: 'Toque a Flauta Mágica para acordar o gigante que bloqueia a rota.', reward: 'Passagem livre + Fóssil', main: false, done: false },
  { id: 'q10', title: 'Fóssil perdido', desc: 'Leve o fóssil ao laboratório para reviver um KiboMon antigo.', reward: 'KiboMon fóssil', main: false, done: false },
  { id: 'q11', title: 'A bicicleta veloz', desc: 'Entregue a encomenda e ganhe a Bicicleta.', reward: 'Bicicleta', main: false, done: false },
  { id: 'q12', title: 'Pescaria na Lagoa', desc: 'Ganhe a Vara de Pescar e pesque um KiboMon de água no Lago do Parque Madureira.', reward: 'Vara de Pescar', main: false, done: false },
  { id: 'q13', title: 'O mito da aurora', desc: 'No pós-jogo, encontre Auralux no Jardim Secreto.', reward: 'KiboMon Mítico #151', main: false, done: false },
  { id: 'q14', title: 'Sonhos da noite', desc: 'No pós-jogo, encontre Sombraluna na Noite Eterna.', reward: 'KiboMon Mítico #152', main: false, done: false },
  { id: 'q15', title: 'A carta da mãe', desc: 'Entregue a carta da mãe ao carteiro da Rua Firmino Fragoso, em Madureira.', reward: 'Selo Dourado', main: false, done: false },
  { id: 'q16', title: 'O KiboMon do shopping', desc: 'Um KiboMon se perdeu perto do Madureira Shopping. Devolva ele ao dono.', reward: 'KiboOrbe x3', main: false, done: false },
  { id: 'q17', title: 'A flor do Parque', desc: 'Encontre a flor rara do Parque Madureira, que só abre ao amanhecer.', reward: 'Antídoto x3', main: false, done: false },
  { id: 'q18', title: 'O guarda da ponte', desc: 'Ajude o guarda da ponte da Rota do Parque a achar sua lanterna perdida.', reward: 'Poção x3', main: false, done: false },
  { id: 'q19', title: 'O fóssil de Cascadura', desc: 'Desenterre um fóssil na pedreira de Cascadura.', reward: 'Fóssil', main: false, done: false },
  { id: 'q20', title: 'O escultor de pedra', desc: 'Leve uma pedra especial ao escultor de Cascadura e ganhe uma Pedra Elemental.', reward: 'Pedra da Folha', main: false, done: false },
  { id: 'q21', title: 'O pescador do lago', desc: 'Ajude o pescador do Lago do Parque Madureira a pescar o peixe gigante.', reward: 'Vara de Pescar', main: false, done: false },
  { id: 'q22', title: 'A gota perdida', desc: 'Ache a gota d\'água mágica atrás da cascata do Parque Madureira.', reward: 'Poção x5', main: false, done: false },
  { id: 'q23', title: 'Apagão na Estação', desc: 'A Estação Madureira apagou! Ajude a religar a energia dos trilhos.', reward: 'Pedra do Trovão', main: false, done: false },
  { id: 'q24', title: 'O trem atrasado', desc: 'Entregue a encomenda no trem da Estação Madureira antes dele partir.', reward: '💰 800', main: false, done: false },
  { id: 'q25', title: 'O espelho do Mercadão', desc: 'Ache o espelho perdido entre as barracas do Mercadão de Madureira.', reward: 'KiboOrbe x3', main: false, done: false },
  { id: 'q26', title: 'O arco-íris do mercado', desc: 'Devolva as cores ao Mercadão de Madureira, que acordou cinza hoje.', reward: 'Pedra da Lua', main: false, done: false },
  { id: 'q27', title: 'O ar que cura', desc: 'Ajude a Cidade Vapor, em São Paulo, a respirar de novo.', reward: 'Antídoto x5', main: false, done: false },
  { id: 'q28', title: 'O jardim de fumaça', desc: 'Plante flores que resistem à fumaça na Cidade Vapor (SP).', reward: 'Pedra da Folha', main: false, done: false },
  { id: 'q29', title: 'O sonho roubado', desc: 'Recupere o sonho roubado na Cidade do Ouro, em Minas Gerais.', reward: 'Pedra do Fogo', main: false, done: false },
  { id: 'q30', title: 'A memória perdida', desc: 'Ache as memórias do velho mineiro nas ladeiras de Minas Gerais.', reward: '💰 1500', main: false, done: false },
  { id: 'q31', title: 'A brasa apagada', desc: 'Reacenda a brasa do Sertão com um KiboMon de fogo, no Nordeste.', reward: 'Pedra do Fogo', main: false, done: false },
  { id: 'q32', title: 'O forró do Sertão', desc: 'Dance o forró e anime a Cidade Brasa do Sertão, no Nordeste.', reward: 'KiboOrbe x3', main: false, done: false },
  { id: 'q33', title: 'A semente do Pampa', desc: 'Plante a semente sagrada na Cidade do Pampa, no Rio Grande do Sul.', reward: 'Pedra da Água', main: false, done: false },
  { id: 'q34', title: 'O chimarrão do gaúcho', desc: 'Tome um chimarrão com o gaúcho do Pampa e ouça a história da Liga.', reward: '💰 2000', main: false, done: false },
  { id: 'q35', title: 'Investigação Eclipse I', desc: 'Espione a Equipe Eclipse na Torre dos Ecos, no Viaduto de Madureira.', reward: 'Pista da Equipe Eclipse', main: true, done: false },
  { id: 'q36', title: 'Investigação Eclipse II', desc: 'Descubra o plano da Equipe Eclipse na Usina de Vaz Lobo.', reward: 'Pista da Equipe Eclipse', main: true, done: false },
  { id: 'q37', title: 'Investigação Eclipse III', desc: 'Invada o Quartel-General da Equipe Eclipse e descubra o plano final.', reward: 'Flauta Mágica', main: true, done: false },
  { id: 'q38', title: 'O cubo mágico', desc: 'Aprenda com o Professor Cedro como funciona o KiboCubo: a KiboOrbe captura, o KiboCubo guarda.', reward: 'KiboOrbe x3', main: false, done: false },
  { id: 'q39', title: 'Mestre da KiboDex', desc: 'Capture 100 KiboMons diferentes e vire Mestre da KiboDex.', reward: 'Pedra da Lua', main: false, done: false },
  { id: 'q40', title: 'Lenda viva', desc: 'Complete a KiboDex com os 152 KiboMons e vire uma Lenda Viva do Brasil.', reward: 'Título de Lenda Viva', main: false, done: false },
];

export const HIDDEN_TECHNIQUES = [
  { name: 'Cortar', desc: 'Corta arbustos que bloqueiam o caminho.', badge: 1 },
  { name: 'Iluminar', desc: 'Ilumina cavernas escuras.', badge: 3 },
  { name: 'Surfar', desc: 'Atravessa a água montado no seu KiboMon.', badge: 2 },
  { name: 'Empurrar', desc: 'Empurra pedras pesadas.', badge: 5 },
  { name: 'Voar', desc: 'Voe entre as cidades que já visitou.', badge: 4 },
];

export const STORY_INTRO = [
  'Há muito tempo, antes das cidades e das estradas, o mundo era só mato, mar e céu.',
  'Foi então que surgiram os KiboMons: criaturas incríveis que vivem ao nosso lado, nas florestas, nas cavernas, no mar e até nas nuvens.',
  'Alguns soltam fogo. Outros nadam como raios. E há os que guardam segredos tão antigos quanto as estrelas.',
  'Diz a lenda que três Guardiões Lendários dormem em masmorras escondidas, esperando por alguém de coração puro.',
  'E que um Guardião Supremo, feito de poeira de estrela, só aparece para quem vence a Liga dos Campeões.',
  'Hoje, essa história começa com você, em Madureira, na Rua Firmino Fragoso, no Rio de Janeiro.',
  'Não é uma aventura rápida: é uma jornada longa, de muitas horas, por Madureira, pelo Brasil inteiro, com 8 ginásios, 40 quests e muitos puzzles.',
  'Seu nome vai ecoar por todas as cidades. Sua jornada vai virar lenda. Pronto para começar?'
];

export const PROFESSOR_LINES = {
  welcome: 'Olá! Eu sou o Professor Cedro, pesquisador dos KiboMons. Que bom que você acordou, dorminhoco!',
  askName: 'Antes de tudo, me diga: qual é o seu nome, jovem treinador?',
  askRival: 'E aquele seu amigo teimoso, que vive te desafiando... qual é o nome dele mesmo?',
  starter: 'Sobre esta mesa estão 3 KiboOrbes. Dentro de cada um dorme um parceiro para a vida toda. Escolha com o coração!',
  rivalBattle: 'Caio: "Heh! Você escolheu esse? Eu fico com o mais forte! Vamos ver quem é o melhor treinador de Madureira!"',
  mother: 'Mãe: "Bom dia, meu amor! O Professor Cedro passou aqui procurando você, na Rua Firmino Fragoso. E não esquece o lanchinho, viu? Treinador que é treinador não luta de barriga vazia!"',
  eclipse: 'Recruta Eclipse: "A Equipe Eclipse vai acordar os Guardiões e o mundo vai conhecer o nosso poder! Saia da frente, criança!"',
  kiboCubo: 'Professor Cedro: "Lembra: a KiboOrbe captura, o KiboCubo guarda! Quando sua equipe de 6 estiver cheia, o parceiro novo vai direto para o KiboCubo. Você abre ele no Centro Kibo ou no PC do seu quarto!"',
  nurse: 'Enfermeira Kibo: "Aqui no Centro Kibo a gente cura seus parceiros com muito carinho. E se a equipe estiver cheia, seus novos amigos esperam no KiboCubo, bem seguros!"',
};

// ============================================================================
// REGIÃO 2 — a Segunda Jornada: do Norte ao Sul, passando pelas lendas do Brasil.
// Libera depois que você vence o Campeão do Maracanã. 8 ginásios novos (insígnias 9 a 16),
// Elite dos 4 e Campeã da Liga Suprema no Pão de Açúcar. Criaturas #153 a #251.
// ============================================================================
import { kid } from './kibomons2';
const wild = (...l: [string, number, number][]) => l.map(([n, min, max]) => ({ id: kid(n), min, max }));

CITIES.push(
  { id: 'cidade-amazonia', name: 'Floresta Verde — Amazônia (AM)', desc: 'Uma cidade sobre palafitas, entre rios largos e árvores gigantes, onde o ar tem cheiro de chuva e fruta madura.', hint: 'O ginásio de Inseto fica na copa das árvores. Leve repelente de coragem.', wild: wild(['Mataclo', 46, 50], ['Vagalumim', 46, 50], ['Tucanito', 47, 51]) },
  { id: 'cidade-nuvens', name: 'Cidade das Nuvens — Brasília (DF)', desc: 'Uma cidade de linhas retas e céu enorme, onde as nuvens parecem passar baixinho sobre as torres.', hint: 'O líder de Voador prefere batalhar com vento forte.', wild: wild(['Nimbinho', 50, 54], ['Rajadinha', 50, 54], ['Mirinho', 51, 55]) },
  { id: 'cidade-pantanal', name: 'Pantanal Dourado — Mato Grosso do Sul (MS)', desc: 'Planícies alagadas cheias de aves, jacarés e silêncio, com um pôr do sol que parece incêndio manso.', hint: 'A líder de Normal é mais forte do que parece. Muito mais.', wild: wild(['Jacarezinho', 54, 58], ['Onçalinha', 54, 58], ['Preguicinha', 55, 59]) },
  { id: 'cidade-lendas', name: 'Cidade das Lendas — Paraty (RJ)', desc: 'Ruas de pedra, casarões antigos e histórias de assombração que ficam mais verdadeiras depois das nove da noite.', hint: 'A líder de Fantasma conta histórias antes de lutar. Escute com atenção.', wild: wild(['Candeim', 58, 62], ['Lobisinho', 58, 62], ['Boitatinha', 59, 63], ['Curupirinha', 59, 63]) },
  { id: 'cidade-capoeira', name: 'Cidade da Capoeira — Salvador (BA)', desc: 'Ladeiras coloridas, tambores na esquina e uma roda de capoeira que nunca para.', hint: 'O Mestre de Lutador só luta depois de entrar na roda. Faça o puzzle!', wild: wild(['Gingado', 60, 64], ['Berimbinho', 60, 64], ['Axezinho', 61, 65], ['Coralito', 61, 65]) },
  { id: 'cidade-aco', name: 'Cidade do Aço — Volta Redonda (RJ)', desc: 'Chaminés, trilhos e guindastes de uma cidade que nasceu da forja e ainda cheira a ferro quente.', hint: 'O Capitão do Aço não aceita dobrar. Cuidado com o Fogo e a Terra.', wild: wild(['Rebitinho', 62, 66], ['Engrenim', 62, 66], ['Farolim', 63, 67], ['Soldadim', 63, 67]) },
  { id: 'cidade-neblina', name: 'Neblina — Campos do Jordão (SP)', desc: 'Pinheiros, lareira e uma neblina tão baixa que você anda de mãos dadas com o frio.', hint: 'Frida Geada vence quem pisa de pressa. Leve algo quente.', wild: wild(['Geadinha', 64, 68], ['Cristalim', 64, 68], ['Pinheirinho', 65, 69], ['Flocim', 65, 69]) },
  { id: 'cidade-cataratas', name: 'Cidade das Cataratas — Foz do Iguaçu (PR)', desc: 'O estrondo das quedas d’água se ouve de longe, e a névoa pinta arco-íris em plena tarde.', hint: 'Última insígnia. Depois, a Estrada Suprema até o Pão de Açúcar.', wild: wild(['Quedinha', 66, 70], ['Serpentim', 66, 70], ['Tuiuzinho', 67, 71], ['Tamanduim', 67, 71]) },
);

GYMS.push(
  { id: 9, city: 'Floresta Verde — Amazônia (AM)', leader: 'Dona Mata', type: 'Inseto', badge: 'Insígnia Copa', badgeDesc: 'A mata inteira reconhece você.', hm: 'Cortar II', team: [{ id: kid('Matabrax'), level: 50 }, { id: kid('Vagalumão'), level: 52 }], puzzle: 'Acenda os vagalumes na ordem certa para abrir a ponte de cipó.', leaderQuote: 'A floresta é minha casa. Respeite as visitas e vai ser bem-vindo.' },
  { id: 10, city: 'Cidade das Nuvens — Brasília (DF)', leader: 'Aviador Cirrus', type: 'Voador', badge: 'Insígnia Planalto', badgeDesc: 'Vento a favor, sempre.', hm: 'Voar III', team: [{ id: kid('Nimbus'), level: 53 }, { id: kid('Arapão'), level: 55 }], puzzle: 'Siga as correntes de vento memorizando os pares de símbolos.', leaderQuote: 'Quem voa não olha para trás. Vamos ver se você aguenta a altura!' },
  { id: 11, city: 'Pantanal Dourado — Mato Grosso do Sul (MS)', leader: 'Dona Pantaneira', type: 'Normal', badge: 'Insígnia Pantanal', badgeDesc: 'Calma por fora, força por dentro.', hm: 'Surfar III', team: [{ id: kid('Onçarão'), level: 56 }, { id: kid('Preguiçoso'), level: 58 }], puzzle: 'Atravesse o pântano pisando só nas pedras seguras.', leaderQuote: 'Normal é o tipo que ninguém leva a sério. E é por isso que ele vence.' },
  { id: 12, city: 'Cidade das Lendas — Paraty (RJ)', leader: 'Mãe Assombra', type: 'Fantasma', badge: 'Insígnia Lenda', badgeDesc: 'As histórias contam sobre você agora.', hm: 'Iluminar III', team: [{ id: kid('Candeão'), level: 58 }, { id: kid('Lobisomão'), level: 60 }], puzzle: 'Memorize o corredor das lamparinas e atravesse sem acordar o casarão.', leaderQuote: 'Eu conto uma história de arrepiar. Depois a gente luta. Combinado?' },
  { id: 13, city: 'Cidade da Capoeira — Salvador (BA)', leader: 'Mestre Berimbau', type: 'Lutador', badge: 'Insígnia Roda', badgeDesc: 'Você entrou na roda e saiu mestre.', hm: 'Empurrar II', team: [{ id: kid('Gingadão'), level: 60 }, { id: kid('Berimbão'), level: 62 }], puzzle: 'Repita o toque do berimbau na ordem certa.', leaderQuote: 'Capoeira é jogo, é luta e é dança. Entre na roda, camarada!' },
  { id: 14, city: 'Cidade do Aço — Volta Redonda (RJ)', leader: 'Capitão Forja', type: 'Metálico', badge: 'Insígnia Aço', badgeDesc: 'Forjada no fogo, dura como o aço.', hm: 'Cortar III', team: [{ id: kid('Rebitão'), level: 62 }, { id: kid('Engrenão'), level: 64 }], puzzle: 'Empurre os blocos de aço até as marcas para ligar a esteira.', leaderQuote: 'Aço não quebra: aço dobra, aprende e volta mais forte.' },
  { id: 15, city: 'Neblina — Campos do Jordão (SP)', leader: 'Frida Geada', type: 'Gelo', badge: 'Insígnia Geada', badgeDesc: 'Nem o inverno te congela.', hm: 'Surfar IV', team: [{ id: kid('Geadão'), level: 64 }, { id: kid('Cristalão'), level: 66 }], puzzle: 'Siga as cores do cristal sem pisar no gelo fino.', leaderQuote: 'Calma. O frio ensina a pensar antes de agir.' },
  { id: 16, city: 'Cidade das Cataratas — Foz do Iguaçu (PR)', leader: 'Mestre Iguaçu', type: 'Dragão', badge: 'Insígnia Catarata', badgeDesc: 'A força de mil quedas d’água.', hm: 'Voar IV', team: [{ id: kid('Jacarão'), level: 66 }, { id: kid('Serpentão'), level: 67 }, { id: kid('Quedão'), level: 68 }], puzzle: 'Cruze as quedas pisando nas pedras na ordem das cinco luzes.', leaderQuote: 'Dragão não é monstro. É respeito que ruge. Venha mostrar o seu!' },
);

export const ELITE_FOUR_2 = [
  { name: 'Lupi, o Noctívago', type: 'Sombrio', team: [{ id: kid('Lobisomão'), level: 68 }, { id: kid('Piranharex'), level: 70 }] },
  { name: 'Rainha Orquídea', type: 'Fada', team: [{ id: kid('Orquidão'), level: 69 }, { id: kid('Axeron'), level: 71 }] },
  { name: 'Sábio Mirão', type: 'Psíquico', team: [{ id: kid('Mirão'), level: 70 }, { id: kid('Serpentrax'), level: 72 }] },
  { name: 'Mestre das Pedras', type: 'Rocha', team: [{ id: kid('Cristalarx'), level: 72 }, { id: kid('Itaquão'), level: 71 }] },
];
export const CHAMPION_2 = { name: 'Dandara, a Campeã Suprema', team: [{ id: kid('Itaquarex'), level: 76 }, { id: kid('Caaporan'), level: 74 }, { id: kid('Boitatan'), level: 75 }, { id: kid('Iaravelle'), level: 74 }] };

/** Total de insígnias que o jogador pode ter agora: 8 na Região 1, 16 depois de vencer o Campeão. */
export function badgeGoal(flags: Record<string, boolean>): number { return flags.champion ? 16 : 8; }

QUESTS.push(
  { id: 'q41', title: 'A Segunda Jornada', desc: 'Depois de vencer o Campeão do Maracanã, siga pela Estrada Federal até a Floresta Verde, na Amazônia.', reward: 'Acesso à Região 2', main: true, done: false },
  { id: 'q42', title: 'As 16 insígnias', desc: 'Vença os 8 novos líderes, da Amazônia a Foz do Iguaçu, e complete as 16 insígnias.', reward: 'Acesso à Liga Suprema', main: true, done: false },
  { id: 'q43', title: 'A Liga Suprema', desc: 'Vença a Elite dos 4 e a Campeã Dandara, no Pão de Açúcar.', reward: 'Título de Campeão Supremo', main: true, done: false },
  { id: 'q44', title: 'Mestre da KiboDex II', desc: 'Capture 200 KiboMons diferentes.', reward: 'Pedra da Lua', main: false, done: false },
  { id: 'q45', title: 'Lenda do Brasil', desc: 'Complete a KiboDex com os 251 KiboMons.', reward: 'Título de Lenda do Brasil', main: false, done: false },
);
