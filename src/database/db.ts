import Dexie, { type EntityTable } from "dexie";

import type { Animal } from "../models/Animal";
import type { Evento } from "../models/Evento";
import type { Lembrete } from "../models/Lembrete";

class GestaoAnimalDatabase extends Dexie {
  animals!: EntityTable<Animal, "id">;
  eventos!: EntityTable<Evento, "id">;
  lembretes!: EntityTable<Lembrete, "id">;

  constructor() {
    super("GestaoAnimalDB");

    this.version(3).stores({
      animals:
        "++id, &identificacao, especie, sexo, status, estadoReprodutivo, dataNascimento, maeId, paiId, [especie+status]",

      eventos:
        "++id, animalId, especie, tipoEvento, dataEvento, [animalId+dataEvento], [especie+tipoEvento]",

      lembretes:
        "++id, animalId, eventoOrigemId, tipo, prioridade, status, dataPrevista, origem, [status+dataPrevista]",
    });

    this.version(4)
      .stores({
        animals:
          "++id, &identificacao, especie, sexo, status, situacaoGestacional, situacaoLactacao, dataNascimento, maeId, paiId, [especie+status], [especie+sexo]",

        eventos:
          "++id, animalId, especie, tipoEvento, dataEvento, [animalId+dataEvento], [especie+tipoEvento]",

        lembretes:
          "++id, animalId, eventoOrigemId, tipo, prioridade, status, dataPrevista, origem, [status+dataPrevista]",
      })
      .upgrade(async (tx) => {
        await tx
          .table("animals")
          .toCollection()
          .modify((animal: any) => {
            const especie = String(
              animal.especie ?? ""
            )
              .trim()
              .toLowerCase();

            const sexo = String(
              animal.sexo ?? ""
            )
              .trim()
              .toLocaleLowerCase("pt-BR")
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "");

            const bovinoFemea =
              especie === "bovino" &&
              sexo === "femea";

            if (!bovinoFemea) {
              delete animal.estadoReprodutivo;
              delete animal.situacaoGestacional;
              delete animal.situacaoLactacao;

              return;
            }

            const antigo =
              animal.estadoReprodutivo;

            switch (antigo) {
              case "Inseminada":
                animal.situacaoGestacional =
                  "Inseminada";

                animal.situacaoLactacao =
                  animal.situacaoLactacao ??
                  "Seca";
                break;

              case "Prenha":
                animal.situacaoGestacional =
                  "Prenha";

                animal.situacaoLactacao =
                  animal.situacaoLactacao ??
                  "Seca";
                break;

              case "Lactando":
                animal.situacaoGestacional =
                  "Não gestante";

                animal.situacaoLactacao =
                  "Lactante";
                break;

              case "Vazia":
              default:
                animal.situacaoGestacional =
                  animal.situacaoGestacional ??
                  "Não gestante";

                animal.situacaoLactacao =
                  animal.situacaoLactacao ??
                  "Seca";
                break;
            }

            delete animal.estadoReprodutivo;
          });
      });
  }
}

export const db = new GestaoAnimalDatabase();