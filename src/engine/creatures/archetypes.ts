// Registro dos arquétipos (planos de corpo) usados pelas famílias.
import { Draw } from './kit';
import { quad, biped } from './mammals';
import { bird, legendBird, bat } from './birds';
import { fish, frog, crab, seal, serpent, tortoise } from './aquatic';
import { dragon } from './dragons';
import { ghost, blob, star, eyeball, cosmic, fairy } from './spirits';
import { robot, rock, plant, insect } from './things';

export const ARCHETYPES: Record<string, Draw> = {
  quad, biped, bird, legendBird, bat, fish, frog, crab, seal, serpent, tortoise,
  dragon, ghost, blob, star, eye: eyeball, cosmic, fairy, robot, rock, plant, insect,
};
