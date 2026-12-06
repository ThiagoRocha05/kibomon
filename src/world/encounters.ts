// Tabelas de encontros extras das rotas.
// Cada cidade tem uma tabela curta (CITIES[].wild). Para a KiboDex ser completável, as demais
// criaturas "de primeiro estágio" são distribuídas pelas rotas com grama alta, das mais antigas
// para as mais novas, e as formas evoluídas vêm por evolução. Lendários e míticos ficam fora
// (aparecem em "Buscar Míticos"), assim como os três iniciais, que o Professor Cedro entrega.
import { KIBOMONS, STARTERS, LEGENDARIES } from '../data/kibomons';
import { CITIES } from '../data/world';
import { MAPS, MAP_ORDER, MAP_META } from './maps';

const MYTHICS = [151, 152, 251];
export interface WildEntry { id: number; min: number; max: number }

function build(): Record<string, WildEntry[]> {
  const used = new Set<number>([...STARTERS, ...LEGENDARIES, ...MYTHICS]);
  CITIES.forEach(c => c.wild.forEach(w => used.add(w.id)));
  const out: Record<string, WildEntry[]> = {};
  ([1, 2] as const).forEach(region => {
    // rotas e mapas com grama alta da região, na ordem de viagem
    const maps = MAP_ORDER.filter(id => MAP_META[id]?.region === region && MAPS[id]?.rows.some(r => r.includes('g')) && id !== 'vila-aurora');
    const pool = KIBOMONS.filter(k => k.stage === 1 && !used.has(k.id) && (region === 1 ? k.id <= 152 : k.id > 152)).map(k => k.id);
    const per = Math.ceil(pool.length / Math.max(1, maps.length));
    maps.forEach((mapId, i) => {
      const city = CITIES.find(c => c.name === MAP_META[mapId].wild);
      const lo = city ? Math.min(...city.wild.map(w => w.min)) : 5;
      const hi = city ? Math.max(...city.wild.map(w => w.max)) : 10;
      out[mapId] = pool.slice(i * per, (i + 1) * per).map(id => ({ id, min: Math.max(2, lo - 1), max: hi + 1 }));
    });
  });
  return out;
}
export const EXTRA_WILD: Record<string, WildEntry[]> = build();
