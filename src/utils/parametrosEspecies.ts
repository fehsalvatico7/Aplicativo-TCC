export interface ParametrosEspecie {
  gestacao: number;
  desmame: number;
}

export const parametrosEspecies: Record<string, ParametrosEspecie> = {

  Bovino: {
    gestacao: 283,
    desmame: 210,
  },

  Suíno: {
    gestacao: 114,
    desmame: 28,
  },

  Ovino: {
    gestacao: 150,
    desmame: 90,
  },

  Caprino: {
    gestacao: 150,
    desmame: 90,
  },

  Equino: {
    gestacao: 340,
    desmame: 180,
  }

};