
import { db } from "../database/db";

import type {
  Evento,
  TipoEvento,
  EstadoAnteriorEvento,
  EstadoAplicadoEvento,
} from "../models/Evento";

import type { Animal } from "../models/Animal";

import {
  podeConfirmarGestacao,
  podeRegistrarParto,
  possuiControleReprodutivo,
} from "../utils/reproduction";

/* =========================================================
   ESPÉCIES SUPORTADAS PARA CONTROLE DE LACTAÇÃO
   ========================================================= */

const ESPECIES_COM_LACTACAO = ["Bovino", "Caprino"];

/* =========================================================
   FUNÇÕES AUXILIARES
   ========================================================= */

function normalizarTexto(value?: string): string {
  return (
    value
      ?.trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") ?? ""
  );
}

function ehFemea(sexo?: string): boolean {
  return normalizarTexto(sexo) === "femea";
}

function suportaLactacao(especie: string, sexo?: string): boolean {
  return ESPECIES_COM_LACTACAO.includes(especie) && ehFemea(sexo);
}

/* =========================================================
   CONTROLE DOS ESTADOS ALTERADOS PELOS EVENTOS
   ========================================================= */

const CAMPOS_RASTREADOS = [
  "peso",
  "status",
  "localizacao",
  "categoria",
  "situacaoGestacional",
  "situacaoLactacao",
] as const;

type CampoRastreado =
  (typeof CAMPOS_RASTREADOS)[number];

function capturarEstado(
  animal: Animal
): EstadoAnteriorEvento {
  return {
    peso: animal.peso ?? null,
    status: animal.status ?? null,
    localizacao: animal.localizacao ?? null,
    categoria: animal.categoria ?? null,
    situacaoGestacional:
      animal.situacaoGestacional ?? null,
    situacaoLactacao:
      animal.situacaoLactacao ?? null,
  };
}

function compararEstados(
  anterior: EstadoAnteriorEvento,
  atual: EstadoAnteriorEvento
): {
  anterior: EstadoAnteriorEvento;
  aplicado: EstadoAplicadoEvento;
} {
  const estadoAnterior: EstadoAnteriorEvento = {};
  const estadoAplicado: EstadoAplicadoEvento = {};

  for (const campo of CAMPOS_RASTREADOS) {
    if (anterior[campo] !== atual[campo]) {
      Object.assign(estadoAnterior, {
        [campo]: anterior[campo],
      });

      Object.assign(estadoAplicado, {
        [campo]: atual[campo],
      });
    }
  }

  return {
    anterior: estadoAnterior,
    aplicado: estadoAplicado,
  };
}

/* =========================================================
   GESTAÇÃO
   ========================================================= */

function obterDiasGestacao(
  especie: string
): number {
  const especieNormalizada =
    normalizarTexto(especie);

  const diasPorEspecie: Record<
    string,
    number
  > = {
    bovino: 283,
    suino: 114,
    equino: 340,
    ovino: 150,
    caprino: 150,
  };

  return (
    diasPorEspecie[
      especieNormalizada
    ] ?? 280
  );
}

function calcularDataPrevistaParto(
  dataReferencia: string,
  especie: string
): string {
  const data = new Date(
    `${dataReferencia}T00:00:00`
  );

  data.setDate(
    data.getDate() +
      obterDiasGestacao(especie)
  );

  return data
    .toISOString()
    .slice(0, 10);
}

/* =========================================================
   BUSCAR ÚLTIMA INSEMINAÇÃO
   ========================================================= */

async function buscarUltimaInseminacao(
  animalId: number
) {
  const eventos =
    await db.eventos
      .where("animalId")
      .equals(animalId)
      .toArray();

  return eventos
    .filter(
      (evento) =>
        evento.tipoEvento ===
        "Inseminação"
    )
    .sort(
      (a, b) =>
        new Date(
          b.dataEvento
        ).getTime() -
        new Date(
          a.dataEvento
        ).getTime()
    )[0];
}

/* =========================================================
   BUSCAR LEMBRETE DE PARTO
   ========================================================= */

async function buscarLembreteParto(
  animalId: number
) {
  return db.lembretes
    .where("animalId")
    .equals(animalId)
    .filter(
      (lembrete) =>
        lembrete.tipo ===
          "Parto Previsto" &&
        lembrete.status ===
          "Pendente"
    )
    .first();
}

/* =========================================================
   CANCELAR TODOS OS LEMBRETES PENDENTES DO ANIMAL
   ========================================================= */

async function cancelarLembretesPendentes(
  animalId: number,
  motivo: string,
  agoraISO: string
) {
  const lembretesPendentes = await db.lembretes
    .where("animalId")
    .equals(animalId)
    .filter((lembrete) => lembrete.status === "Pendente")
    .toArray();

  for (const lembrete of lembretesPendentes) {
    await db.lembretes.update(lembrete.id!, {
      status: "Cancelado",
      concluido: false,
      descricao: lembrete.descricao
        ? `${lembrete.descricao} (${motivo})`
        : motivo,
      dataAtualizacao: agoraISO,
    });
  }
}

/* =========================================================
   PRIORIDADE DO LEMBRETE
   ========================================================= */

function calcularPrioridade(
  dataPrevista: string
): "Baixa" | "Média" | "Alta" | "Crítica" {
  const hoje = new Date();
  const data = new Date(
    `${dataPrevista}T00:00:00`
  );

  hoje.setHours(0, 0, 0, 0);
  data.setHours(0, 0, 0, 0);

  const diferenca =
    Math.ceil(
      (data.getTime() -
        hoje.getTime()) /
        (1000 * 60 * 60 * 24)
    );

  if (diferenca <= 7) {
    return "Crítica";
  }

  if (diferenca <= 14) {
    return "Alta";
  }

  if (diferenca <= 30) {
    return "Média";
  }

  return "Baixa";
}

/* =========================================================
   VALIDAÇÃO
   ========================================================= */

async function validarEvento(
  animalId: number,
  tipo: TipoEvento
) {
  const animal =
    await db.animals.get(animalId);

  if (!animal) {
    throw new Error(
      "Animal não encontrado."
    );
  }

  /* -------------------------------------------------------
     INSEMINAÇÃO
     ------------------------------------------------------- */

  if (tipo === "Inseminação") {
    if (!ehFemea(animal.sexo)) {
      throw new Error(
        "A inseminação só pode ser registrada para animais fêmeas."
      );
    }

    if (
      possuiControleReprodutivo(animal) &&
      animal.situacaoGestacional ===
        "Prenha"
    ) {
      throw new Error(
        "Não é possível registrar uma nova inseminação enquanto a gestação estiver confirmada."
      );
    }

    return animal;
  }

  /* -------------------------------------------------------
     CONFIRMAÇÃO DE GESTAÇÃO
     ------------------------------------------------------- */

  if (
    tipo ===
    "Confirmação de Gestação"
  ) {
    if (!ehFemea(animal.sexo)) {
      throw new Error(
        "A confirmação de gestação só pode ser registrada para animais fêmeas."
      );
    }

    if (
      possuiControleReprodutivo(animal) &&
      !podeConfirmarGestacao(animal)
    ) {
      throw new Error(
        "Não é possível confirmar a gestação sem uma inseminação ativa."
      );
    }

    const inseminacao =
      await buscarUltimaInseminacao(
        animal.id!
      );

    if (!inseminacao) {
      throw new Error(
        "Não foi encontrada uma inseminação anterior para este animal."
      );
    }

    return animal;
  }

  /* -------------------------------------------------------
     PARTO
     ------------------------------------------------------- */

  if (tipo === "Parto") {
    if (!ehFemea(animal.sexo)) {
      throw new Error(
        "O parto só pode ser registrado para animais fêmeas."
      );
    }

    if (
      possuiControleReprodutivo(animal) &&
      !podeRegistrarParto(animal)
    ) {
      throw new Error(
        "O parto só pode ser registrado para fêmeas com gestação confirmada."
      );
    }

    return animal;
  }

  /* -------------------------------------------------------
     PERDA GESTACIONAL
     ------------------------------------------------------- */

  if (
    tipo ===
    "Perda Gestacional"
  ) {
    if (!ehFemea(animal.sexo)) {
      throw new Error(
        "A perda gestacional só pode ser registrada para animais fêmeas."
      );
    }

    if (
      possuiControleReprodutivo(animal) &&
      animal.situacaoGestacional !==
        "Prenha"
    ) {
      throw new Error(
        "A perda gestacional só pode ser registrada enquanto a gestação estiver confirmada."
      );
    }

    return animal;
  }

  /* -------------------------------------------------------
     AJUSTE DE LACTAÇÃO
     ------------------------------------------------------- */

  if (
    tipo ===
    "Ajuste de Lactação"
  ) {
    if (!suportaLactacao(animal.especie, animal.sexo)) {
      throw new Error(
        "O ajuste de lactação está disponível apenas para fêmeas das espécies Bovino e Caprino."
      );
    }

    return animal;
  }

  /* -------------------------------------------------------
     INDUÇÃO DE LACTAÇÃO
     ------------------------------------------------------- */

  if (
    tipo ===
    "Indução de Lactação"
  ) {
    if (!suportaLactacao(animal.especie, animal.sexo)) {
      throw new Error(
        "A indução de lactação está disponível apenas para fêmeas das espécies Bovino e Caprino."
      );
    }

    if (
      animal.situacaoLactacao ===
      "Lactante"
    ) {
      throw new Error(
        "Este animal já está registrado como lactante."
      );
    }

    return animal;
  }

  return animal;
}

/* =========================================================
   SERVICE
   ========================================================= */

export const eventService = {
  async registrar(
    evento: Omit<
      Evento,
      "id" | "especie" | "estadoAnterior" | "estadoAplicado"
    >
  ) {
    return db.transaction(
      "rw",
      db.animals,
      db.eventos,
      db.lembretes,
      async () => {
        const animal =
          await validarEvento(
            evento.animalId,
            evento.tipoEvento
          );

        const agoraISO = new Date().toISOString();
        const estadoInicial = capturarEstado(animal);

        /* ---------------------------------------------------
           REGISTRA O EVENTO
           --------------------------------------------------- */

        const eventoId =
          await db.eventos.add({
            ...evento,
            especie:
              animal.especie,
          });

        /* ---------------------------------------------------
           INSEMINAÇÃO
           --------------------------------------------------- */

        if (
          evento.tipoEvento ===
          "Inseminação"
        ) {
          if (
            possuiControleReprodutivo(
              animal
            )
          ) {
            await db.animals.update(
              animal.id!,
              {
                situacaoGestacional:
                  "Inseminada",
                dataAtualizacao: agoraISO,
              }
            );
          }
        }

        /* ---------------------------------------------------
           CONFIRMAÇÃO DE GESTAÇÃO
           --------------------------------------------------- */

        if (
          evento.tipoEvento ===
          "Confirmação de Gestação"
        ) {
          if (
            possuiControleReprodutivo(
              animal
            )
          ) {
            await db.animals.update(
              animal.id!,
              {
                situacaoGestacional:
                  "Prenha",
                dataAtualizacao: agoraISO,
              }
            );
          }

          const ultimaInseminacao =
            await buscarUltimaInseminacao(
              animal.id!
            );

          if (!ultimaInseminacao) {
            throw new Error(
              "Não foi encontrada uma inseminação anterior para calcular a previsão do parto."
            );
          }

          const dataPrevista =
            calcularDataPrevistaParto(
              ultimaInseminacao.dataEvento,
              animal.especie
            );

          const lembreteExistente =
            await buscarLembreteParto(
              animal.id!
            );

          if (!lembreteExistente) {
            await db.lembretes.add({
              animalId:
                animal.id!,

              eventoOrigemId:
                eventoId,

              tipo:
                "Parto Previsto",

              titulo:
                `Parto previsto - ${animal.identificacao}`,

              descricao:
                `Previsão de parto calculada automaticamente a partir da inseminação registrada para ${animal.especie}.`,

              prioridade:
                calcularPrioridade(
                  dataPrevista
                ),

              dataPrevista,

              status:
                "Pendente",

              origem:
                "Evento",

              concluido:
                false,

              dataCadastro:
                agoraISO,

              dataAtualizacao:
                agoraISO,
            });
          }
        }

        /* ---------------------------------------------------
           PARTO
           --------------------------------------------------- */

        if (
          evento.tipoEvento ===
          "Parto"
        ) {
          const eLactanteDefato = ESPECIES_COM_LACTACAO.includes(animal.especie);
          const ehCorte = animal.aptidao === "Corte";

          const novaLactacao = (!eLactanteDefato || ehCorte) ? "Não se aplica" : "Lactante";

          await db.animals.update(
            animal.id!,
            {
              categoria: "Vaca/Matriz",
              situacaoGestacional: "Não gestante",
              situacaoLactacao: novaLactacao,
              dataAtualizacao: agoraISO,
            }
          );

          const lembreteParto =
            await buscarLembreteParto(
              animal.id!
            );

          if (
            lembreteParto?.id
          ) {
            await db.lembretes.update(
              lembreteParto.id,
              {
                status:
                  "Concluído",

                concluido:
                  true,

                dataConclusao:
                  agoraISO.slice(0, 10),

                dataAtualizacao:
                  agoraISO,
              }
            );
          }
        }

        /* ---------------------------------------------------
           PERDA GESTACIONAL
           --------------------------------------------------- */

        if (
          evento.tipoEvento ===
          "Perda Gestacional"
        ) {
          await db.animals.update(
            animal.id!,
            {
              situacaoGestacional:
                "Não gestante",
              dataAtualizacao: agoraISO,
            }
          );

          const lembreteParto =
            await buscarLembreteParto(
              animal.id!
            );

          if (
            lembreteParto?.id
          ) {
            await db.lembretes.update(
              lembreteParto.id,
              {
                status:
                  "Cancelado",

                concluido:
                  false,

                dataAtualizacao:
                  agoraISO,
              }
            );
          }
        }

        /* ---------------------------------------------------
           AJUSTE DE LACTAÇÃO
           --------------------------------------------------- */

        if (
          evento.tipoEvento ===
          "Ajuste de Lactação"
        ) {
          const novaSituacao =
            evento.detalhes
              ?.situacaoLactacao;

          if (
            novaSituacao !==
              "Lactante" &&
            novaSituacao !==
              "Seca" &&
            novaSituacao !==
              "Não se aplica"
          ) {
            throw new Error(
              "Selecione uma situação de lactação válida."
            );
          }

          await db.animals.update(
            animal.id!,
            {
              situacaoLactacao:
                novaSituacao,
              dataAtualizacao: agoraISO,
            }
          );
        }

        /* ---------------------------------------------------
           INDUÇÃO DE LACTAÇÃO
           --------------------------------------------------- */

        if (
          evento.tipoEvento ===
          "Indução de Lactação"
        ) {
          await db.animals.update(
            animal.id!,
            {
              situacaoLactacao:
                "Lactante",
              dataAtualizacao: agoraISO,
            }
          );
        }

        /* ---------------------------------------------------
           PESAGEM
           --------------------------------------------------- */

        if (
          evento.tipoEvento ===
            "Pesagem" &&
          evento.detalhes?.peso !=
            null
        ) {
          await db.animals.update(
            animal.id!,
            {
              peso:
                evento.detalhes.peso,
              dataAtualizacao: agoraISO,
            }
          );
        }

        /* ---------------------------------------------------
           VENDA
           --------------------------------------------------- */

        if (
          evento.tipoEvento ===
          "Venda"
        ) {
          await db.animals.update(
            animal.id!,
            {
              status:
                "Vendido",
              dataAtualizacao: agoraISO,
            }
          );

          await cancelarLembretesPendentes(
            animal.id!,
            "Cancelado automaticamente devido à venda do animal",
            agoraISO
          );
        }

        /* ---------------------------------------------------
           TRANSFERÊNCIA
           --------------------------------------------------- */

        if (
          evento.tipoEvento ===
          "Transferência"
        ) {
          await db.animals.update(
            animal.id!,
            {
              status:
                "Transferido",

              localizacao:
                evento.detalhes
                  ?.destino,
              dataAtualizacao: agoraISO,
            }
          );

          await cancelarLembretesPendentes(
            animal.id!,
            "Cancelado automaticamente devido à transferência do animal",
            agoraISO
          );
        }

        /* ---------------------------------------------------
           ÓBITO
           --------------------------------------------------- */

        if (
          evento.tipoEvento ===
          "Óbito"
        ) {
          await db.animals.update(
            animal.id!,
            {
              status: "Óbito",
              situacaoGestacional: "Não gestante",
              situacaoLactacao: "Seca",
              dataAtualizacao: agoraISO,
            }
          );

          await cancelarLembretesPendentes(
            animal.id!,
            "Cancelado automaticamente devido ao óbito do animal",
            agoraISO
          );
        }

        // Captura o estado final após todas as alterações do evento.
        const animalFinal = await db.animals.get(animal.id!);

        if (animalFinal) {
          const estadoFinal = capturarEstado(animalFinal);
          const estados = compararEstados(
            estadoInicial,
            estadoFinal
          );

          await db.eventos.update(eventoId, {
            estadoAnterior: estados.anterior,
            estadoAplicado: estados.aplicado,
          });
        }

        return eventoId;
      }
    );
  },

  /* =========================================================
     EXCLUIR EVENTO E RESTAURAR ESTADOS ANTERIORES
     ========================================================= */

  async excluir(
    id: number
  ): Promise<void> {
    await db.transaction(
      "rw",
      db.animals,
      db.eventos,
      db.lembretes,
      async () => {
        // Busca o evento antes de removê-lo.
        const evento = await db.eventos.get(id);

        if (!evento) {
          return;
        }

        const animal = await db.animals.get(
          evento.animalId
        );

        // Remove os lembretes diretamente vinculados ao evento.
        await db.lembretes
          .where("eventoOrigemId")
          .equals(id)
          .delete();

        // Remove o evento do histórico.
        await db.eventos.delete(id);

        // Eventos antigos não possuem os estados registrados.
        if (
          !animal ||
          !evento.estadoAplicado ||
          !evento.estadoAnterior
        ) {
          return;
        }

        const atualizacoes: Partial<Animal> = {};

        for (const campo of CAMPOS_RASTREADOS) {
          // Só processa campos que este evento realmente alterou.
          if (
            !Object.prototype.hasOwnProperty.call(
              evento.estadoAplicado,
              campo
            )
          ) {
            continue;
          }

          const valorAplicado = evento.estadoAplicado[campo];
          const valorAnterior = evento.estadoAnterior[campo];

          // Procura o evento posterior mais antigo que também
          // modificou este campo do mesmo animal.
          const eventosPosteriores = await db.eventos
            .where("animalId")
            .equals(evento.animalId)
            .toArray();

          const proximoEvento = eventosPosteriores
            .filter(
              (outroEvento) =>
                (outroEvento.id ?? 0) > id &&
                Object.prototype.hasOwnProperty.call(
                  outroEvento.estadoAplicado ?? {},
                  campo
                )
            )
            .sort(
              (a, b) => (a.id ?? 0) - (b.id ?? 0)
            )[0];

          if (proximoEvento?.id !== undefined) {
            // Transfere o valor anterior para o próximo evento.
            // Assim, se ele for excluído depois, poderá restaurar
            // corretamente o estado que existia antes desta sequência.
            const estadoAnteriorSeguinte = {
              ...(proximoEvento.estadoAnterior ?? {}),
            };

            if (
              estadoAnteriorSeguinte[campo] === valorAplicado
            ) {
              Object.assign(estadoAnteriorSeguinte, {
                [campo]: valorAnterior,
              });

              await db.eventos.update(
                proximoEvento.id,
                {
                  estadoAnterior: estadoAnteriorSeguinte,
                }
              );
            }

            // Existe uma alteração posterior; não sobrescreve
            // o estado atual do animal.
            continue;
          }

          // Normaliza undefined para null na comparação, pois os
          // campos opcionais são armazenados como null no snapshot.
          const valorAtual =
            (animal as unknown as Record<CampoRastreado, unknown>)[campo] ?? null;

          // Só restaura se ninguém modificou o campo depois deste evento.
          if (valorAtual === valorAplicado) {
            Object.assign(atualizacoes, {
              [campo]:
                valorAnterior === null
                  ? undefined
                  : valorAnterior,
            });
          }
        }

        if (Object.keys(atualizacoes).length > 0) {
          await db.animals.update(
            evento.animalId,
            {
              ...atualizacoes,
              dataAtualizacao: new Date().toISOString(),
            }
          );
        }
      }
    );
  },
};
