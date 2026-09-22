import { db } from "../database/db";

import type { Animal } from "../models/Animal";

import { possuiControleReprodutivo } from "../utils/reproduction";

export const animalService = {
  async criar(
    animal: Omit<Animal, "id">
  ) {
    const novoAnimal: Animal = {
      ...animal,
    };

    if (
      possuiControleReprodutivo(novoAnimal)
    ) {
      novoAnimal.situacaoGestacional =
        novoAnimal.situacaoGestacional ??
        "Não gestante";

      novoAnimal.situacaoLactacao =
        novoAnimal.situacaoLactacao ??
        "Seca";
    } else {
      delete novoAnimal.situacaoGestacional;
      delete novoAnimal.situacaoLactacao;
    }

    return db.animals.add(novoAnimal);
  },

  async atualizar(
    id: number,
    changes: Partial<Animal>
  ) {
    const animalAtual =
      await db.animals.get(id);

    if (!animalAtual) {
      throw new Error(
        "Animal não encontrado."
      );
    }

    const atualizado: Animal = {
      ...animalAtual,
      ...changes,
      id,
    };

    if (
      possuiControleReprodutivo(atualizado)
    ) {
      atualizado.situacaoGestacional ??=
        "Não gestante";

      atualizado.situacaoLactacao ??=
        "Seca";
    } else {
      atualizado.situacaoGestacional =
        undefined;

      atualizado.situacaoLactacao =
        undefined;
    }

    await db.animals.put(atualizado);
  },

  async obter(id: number) {
    return db.animals.get(id);
  },
};