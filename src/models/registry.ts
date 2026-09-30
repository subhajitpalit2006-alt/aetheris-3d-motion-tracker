import { EducationalModel } from './types';
import { AtomModel } from './atoms/AtomModel';
import { WaterMolecule } from './molecules/WaterMolecule';

export const MODEL_REGISTRY: Record<string, EducationalModel> = {
  bohr_atom: {
    id: 'bohr_atom',
    name: 'Procedural Bohr Atom',
    category: 'atoms',
    description: 'Interactive Bohr atomic model with customizable elements, electron orbitals, and spring-physics interactions.',
    Component: AtomModel,
  },
  water_molecule: {
    id: 'water_molecule',
    name: 'Water Molecule (H₂O)',
    category: 'molecules',
    description: 'Polar covalent bonding between Oxygen and two Hydrogen atoms with a 104.5° bent geometry and elastic bond stretching.',
    Component: WaterMolecule,
  },
};

export function getModelById(id: string): EducationalModel | undefined {
  return MODEL_REGISTRY[id];
}

export function getAllModels(): EducationalModel[] {
  return Object.values(MODEL_REGISTRY);
}
