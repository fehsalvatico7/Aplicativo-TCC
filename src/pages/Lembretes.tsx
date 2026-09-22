import "../styles/lembretes.css";

import {
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  useLiveQuery,
} from "dexie-react-hooks";

import {
  AlertTriangle,
  CalendarDays,
  Check,
  Clock,
  X,
} from "lucide-react";

import { db } from "../database/db";

import type {
  Lembrete,
  PrioridadeLembrete,
} from "../models/Lembrete";

import type {
  Evento,
} from "../models/Evento";

import { eventService } from "../services/eventService";

/* ==========================================
   TIPOS
   ========================================== */

type FiltroStatus =
  | "Pendente"
  | "Concluído"
  | "Cancelado"
  | "Todos";


/* ==========================================
   COMPONENTE
   ========================================== */

export default function Lembretes() {
  const navigate = useNavigate();

  const [filtro, setFiltro] =
    useState<FiltroStatus>("Pendente");

  const [
    lembreteParaConcluir,
    setLembreteParaConcluir,
  ] = useState<Lembrete | null>(null);

  const [
    lembreteConcluido,
    setLembreteConcluido,
  ] = useState<Lembrete | null>(null);

  const [
    lembreteParaCancelarParto,
    setLembreteParaCancelarParto,
  ] = useState<Lembrete | null>(null);

  const [
    mostrarModalFilhote,
    setMostrarModalFilhote,
  ] = useState(false);

  const [
    erro,
    setErro,
  ] = useState("");


  /* ==========================================
     DADOS
     ========================================== */

  const lembretes =
    useLiveQuery(
      () =>
        db.lembretes
          .orderBy("dataPrevista")
          .toArray(),
      [],
      []
    );

  const animais =
    useLiveQuery(
      () =>
        db.animals.toArray(),
      [],
      []
    );


  /* ==========================================
     MAPA DE ANIMAIS
     ========================================== */

  const animaisMap =
    useMemo(() => {
      const mapa = new Map<
        number,
        (typeof animais)[number]
      >();

      animais.forEach(
        (animal) => {
          if (
            animal.id !== undefined
          ) {
            mapa.set(
              animal.id,
              animal
            );
          }
        }
      );

      return mapa;
    }, [animais]);


  /* ==========================================
     FILTRO
     ========================================== */

  const lembretesFiltrados =
    useMemo(() => {
      if (
        filtro === "Todos"
      ) {
        return lembretes;
      }

      return lembretes.filter(
        (lembrete) =>
          lembrete.status ===
          filtro
      );
    }, [
      lembretes,
      filtro,
    ]);


  /* ==========================================
     QUANTIDADE PENDENTE
     ========================================== */

  const quantidadePendentes =
    useMemo(
      () =>
        lembretes.filter(
          (lembrete) =>
            lembrete.status ===
            "Pendente"
        ).length,
      [lembretes]
    );


  /* ==========================================
     CONCLUIR LEMBRETE
     ========================================== */

  async function confirmarConclusao() {
    if (
      !lembreteParaConcluir?.id
    ) {
      return;
    }

    setErro("");

    try {
      const lembrete =
        lembreteParaConcluir;

      const agora =
        new Date();

      const dataHoje =
        agora
          .toISOString()
          .slice(0, 10);


      /* --------------------------------------
         1. Verifica se é um lembrete de parto
         -------------------------------------- */

      const ehParto =
        normalizarTexto(
          lembrete.tipo
        ).includes("parto");


      /* --------------------------------------
         2. Se for parto previsto,
            registrar o parto através
            do eventService
         -------------------------------------- */

      if (
        ehParto &&
        lembrete.animalId
      ) {
        const animal =
          await db.animals.get(
            lembrete.animalId
          );

        if (!animal) {
          throw new Error(
            "Animal associado ao lembrete não foi encontrado."
          );
        }

        const partoExistente =
          await db.eventos
            .where("animalId")
            .equals(animal.id!)
            .filter(
              (evento) =>
                evento.tipoEvento ===
                  "Parto" &&
                evento.dataEvento ===
                  dataHoje
            )
            .first();

        if (!partoExistente) {
          const eventoParto: Evento = {
            animalId:
              animal.id!,

            especie:
              animal.especie,

            tipoEvento:
              "Parto",

            dataEvento:
              dataHoje,

            descricao:
              "Parto registrado a partir da conclusão do lembrete de parto previsto.",

            detalhes: {},
          };

          await eventService.registrar(
            eventoParto
          );
        } else {
          await db.animals.update(
            animal.id!,
            {
              situacaoGestacional:
                "Não gestante",

              situacaoLactacao:
                "Lactante",
            }
          );
        }
      }


      /* --------------------------------------
         3. Concluir o lembrete
         -------------------------------------- */

      await db.lembretes.update(
        lembrete.id,
        {
          status:
            "Concluído",

          concluido:
            true,

          dataConclusao:
            dataHoje,

          dataAtualizacao:
            agora.toISOString(),
        }
      );

      setLembreteParaConcluir(
        null
      );

      if (ehParto) {
        setLembreteConcluido(
          lembrete
        );

        setMostrarModalFilhote(
          true
        );
      }

    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível concluir o lembrete."
      );
    }
  }


  /* ==========================================
     CANCELAR LEMBRETE (DISPARADOR)
     ========================================== */

  function handleCliqueCancelar(lembrete: Lembrete) {
    const ehParto = normalizarTexto(lembrete.tipo).includes("parto");

    if (ehParto) {
      setLembreteParaCancelarParto(lembrete);
    } else {
      executarCancelamentoSimples(lembrete);
    }
  }


  /* ==========================================
     EXECUTA CANCELAMENTO SIMPLES
     ========================================== */

  async function executarCancelamentoSimples(lembrete: Lembrete) {
    if (!lembrete.id) return;

    try {
      const agora = new Date().toISOString();

      await db.lembretes.update(lembrete.id, {
        status: "Cancelado",
        concluido: false,
        dataAtualizacao: agora,
      });

      setLembreteParaCancelarParto(null);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível cancelar o lembrete."
      );
    }
  }


  /* ==========================================
     CONFIRMA PERDA GESTACIONAL E CANCELA LEMBRETE
     ========================================== */

  async function confirmarPerdaGestacional() {
    if (!lembreteParaCancelarParto?.id) return;

    setErro("");

    try {
      const lembrete = lembreteParaCancelarParto;
      const agora = new Date();
      const dataHoje = agora.toISOString().slice(0, 10);

      if (lembrete.animalId) {
        const animal = await db.animals.get(lembrete.animalId);

        if (animal) {
          const eventoPerda: Evento = {
            animalId: animal.id!,
            especie: animal.especie,
            tipoEvento: "Perda Gestacional",
            dataEvento: dataHoje,
            descricao: "Perda gestacional registrada ao cancelar o lembrete de parto previsto.",
            detalhes: {},
          };

          // Registra o evento no histórico (o service tratará as regras)
          await eventService.registrar(eventoPerda);

          // Garante a atualização para "Não gestante"
          await db.animals.update(animal.id!, {
            situacaoGestacional: "Não gestante",
          });
        }
      }

      // Cancela o lembrete
      await db.lembretes.update(lembrete.id, {
        status: "Cancelado",
        concluido: false,
        dataAtualizacao: agora.toISOString(),
      });

      setLembreteParaCancelarParto(null);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível registrar a perda gestacional."
      );
    }
  }


  /* ==========================================
     CADASTRAR FILHOTE
     ========================================== */

  function cadastrarFilhote() {
    if (
      !lembreteConcluido?.animalId
    ) {
      return;
    }

    navigate(
      "/animals/register",
      {
        state: {
          maeId:
            lembreteConcluido.animalId,

          dataNascimento:
            new Date()
              .toISOString()
              .slice(0, 10),
        },
      }
    );

    setMostrarModalFilhote(
      false
    );

    setLembreteConcluido(
      null
    );
  }


  /* ==========================================
     NÃO CADASTRAR FILHOTE
     ========================================== */

  function fecharModalFilhote() {
    setMostrarModalFilhote(
      false
    );

    setLembreteConcluido(
      null
    );
  }


  /* ==========================================
     RENDER
     ========================================== */

  return (
    <main className="page">

      {/* ======================================
          CABEÇALHO
          ====================================== */}

      <div className="page-header">

        <div>
          <span className="eyebrow">
            Agenda inteligente
          </span>

          <h1>
            Lembretes
          </h1>

          <p>
            Controle pendências automáticas
            e manuais.
          </p>
        </div>

      </div>


      {/* ======================================
          ERRO
          ====================================== */}

      {erro && (
        <div className="lembretes-error">
          {erro}

          <button
            type="button"
            onClick={() =>
              setErro("")
            }
            aria-label="Fechar mensagem"
          >
            <X size={16} />
          </button>
        </div>
      )}


      {/* ======================================
          FILTROS
          ====================================== */}

      <section className="lembretes-toolbar">

        <div className="lembretes-filter">

          <label htmlFor="filtro-status">
            Exibir
          </label>

          <select
            id="filtro-status"
            value={filtro}
            onChange={(event) =>
              setFiltro(
                event.target
                  .value as FiltroStatus
              )
            }
          >
            <option value="Pendente">
              Pendentes
            </option>

            <option value="Concluído">
              Concluídos
            </option>

            <option value="Cancelado">
              Cancelados
            </option>

            <option value="Todos">
              Todos
            </option>
          </select>

        </div>


        <div className="lembretes-counter">
          <Clock size={17} />

          <span>
            {quantidadePendentes}{" "}
            pendente
            {quantidadePendentes === 1
              ? ""
              : "s"}
          </span>
        </div>

      </section>


      {/* ======================================
          LISTA
          ====================================== */}

      <section className="lembretes-list">

        {lembretesFiltrados.length ===
        0 ? (

          <div className="lembretes-empty">

            <CalendarDays
              size={42}
            />

            <h2>
              Nenhum lembrete encontrado
            </h2>

            <p>
              Não existem lembretes
              correspondentes ao filtro
              selecionado.
            </p>

          </div>

        ) : (

          lembretesFiltrados.map(
            (lembrete) => {

              const animal =
                lembrete.animalId
                  ? animaisMap.get(
                      lembrete.animalId
                    )
                  : undefined;

              const dias =
                calcularDiasRestantes(
                  lembrete.dataPrevista
                );

              const prioridade =
                calcularPrioridade(
                  dias
                );

              return (
                <article
                  className={`lembrete-card status-${normalizarClasse(
                    lembrete.status
                  )}`}
                  key={lembrete.id}
                >

                  {/* --------------------------------
                      CABEÇALHO DO CARD
                      -------------------------------- */}

                  <div className="lembrete-card-header">

                    <div className="lembrete-title-area">

                      <div className="lembrete-icon">
                        <CalendarDays
                          size={21}
                        />
                      </div>

                      <div>

                        <h2>
                          {lembrete.titulo}
                        </h2>

                        <span>
                          {lembrete.tipo}
                        </span>

                      </div>

                    </div>


                    <span
                      className={`lembrete-priority prioridade-${normalizarClasse(
                        prioridade
                      )}`}
                    >
                      {prioridade}
                    </span>

                  </div>


                  {/* --------------------------------
                      DESCRIÇÃO
                      -------------------------------- */}

                  {lembrete.descricao && (
                    <p className="lembrete-description">
                      {lembrete.descricao}
                    </p>
                  )}


                  {/* --------------------------------
                      INFORMAÇÕES
                      -------------------------------- */}

                  <div className="lembrete-info-grid">

                    <div className="lembrete-info">

                      <span>
                        Animal
                      </span>

                      <strong>
                        {animal
                          ?.identificacao ??
                          "Não informado"}
                      </strong>

                    </div>


                    <div className="lembrete-info">

                      <span>
                        Data prevista
                      </span>

                      <strong>
                        {formatarData(
                          lembrete.dataPrevista
                        )}
                      </strong>

                    </div>


                    <div className="lembrete-info">

                      <span>
                        Situação
                      </span>

                      <strong
                        className={`dias-${
                          dias < 0
                            ? "atrasado"
                            : dias === 0
                              ? "hoje"
                              : "normal"
                        }`}
                      >
                        {formatarDias(
                          dias
                        )}
                      </strong>

                    </div>


                    <div className="lembrete-info">

                      <span>
                        Origem
                      </span>

                      <strong>
                        {lembrete.origem}
                      </strong>

                    </div>

                  </div>


                  {/* --------------------------------
                      AÇÕES
                      -------------------------------- */}

                  {lembrete.status ===
                    "Pendente" && (

                    <div className="lembrete-actions">

                      <button
                        type="button"
                        className="lembrete-button cancel"
                        onClick={() =>
                          handleCliqueCancelar(
                            lembrete
                          )
                        }
                      >
                        <X size={16} />

                        Cancelar
                      </button>


                      <button
                        type="button"
                        className="lembrete-button complete"
                        onClick={() =>
                          setLembreteParaConcluir(
                            lembrete
                          )
                        }
                      >
                        <Check size={16} />

                        Concluir
                      </button>

                    </div>

                  )}

                </article>
              );
            }
          )

        )}

      </section>


      {/* ======================================
          MODAL 1
          CONFIRMAR CONCLUSÃO
          ====================================== */}

      {lembreteParaConcluir && (

        <div
          className="modal-overlay"
          role="presentation"
          onMouseDown={(event) => {

            if (
              event.target ===
              event.currentTarget
            ) {
              setLembreteParaConcluir(
                null
              );
            }

          }}
        >

          <div
            className="confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmar-conclusao-title"
          >

            <div className="confirm-modal-icon">
              <Check size={25} />
            </div>

            <h2 id="confirmar-conclusao-title">
              Concluir lembrete?
            </h2>

            <p>
              Tem certeza de que deseja
              marcar este lembrete como
              concluído?
            </p>

            <strong className="modal-reminder-name">
              {lembreteParaConcluir.titulo}
            </strong>


            <div className="modal-actions">

              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setLembreteParaConcluir(
                    null
                  )
                }
              >
                Voltar
              </button>


              <button
                type="button"
                className="primary-button"
                onClick={
                  confirmarConclusao
                }
              >
                <Check size={17} />

                Sim, concluir
              </button>

            </div>

          </div>

        </div>

      )}


      {/* ======================================
          MODAL 2
          CADASTRAR FILHOTE
          ====================================== */}

      {mostrarModalFilhote &&
        lembreteConcluido && (

          <div
            className="modal-overlay"
            role="presentation"
          >

            <div
              className="confirm-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="cadastrar-filhote-title"
            >

              <div className="confirm-modal-icon">
                <CalendarDays
                  size={25}
                />
              </div>

              <h2 id="cadastrar-filhote-title">
                Cadastrar filhote?
              </h2>

              <p>
                O parto foi registrado
                com sucesso.
              </p>

              <p>
                Deseja cadastrar agora o
                filhote nascido desse parto?
              </p>


              <div className="modal-actions">

                <button
                  type="button"
                  className="secondary-button"
                  onClick={
                    fecharModalFilhote
                  }
                >
                  Agora não
                </button>


                <button
                  type="button"
                  className="primary-button"
                  onClick={
                    cadastrarFilhote
                  }
                >
                  Cadastrar filhote
                </button>

              </div>

            </div>

          </div>

        )}


      {/* ======================================
          MODAL 3
          CANCELAR PARTO / PERDA GESTACIONAL
          ====================================== */}

      {lembreteParaCancelarParto && (

        <div
          className="modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setLembreteParaCancelarParto(null);
            }
          }}
        >

          <div
            className="confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmar-perda-title"
          >

            <div className="confirm-modal-icon" style={{ backgroundColor: "#fee2e2", color: "#dc2626" }}>
              <AlertTriangle size={25} />
            </div>

            <h2 id="confirmar-perda-title">
              Deseja registrar perda gestacional?
            </h2>

            <p>
              Você está cancelando um lembrete de parto. Ao confirmar a perda gestacional, o animal terá sua situação alterada para <strong>NÃO GESTANTE</strong> e um evento será registrado em seu histórico.
            </p>

            <strong className="modal-reminder-name">
              {lembreteParaCancelarParto.titulo}
            </strong>

            <div className="modal-actions" style={{ flexDirection: "column", gap: "8px" }}>

              <button
                type="button"
                className="primary-button"
                style={{ backgroundColor: "#dc2626", color: "#fff", width: "100%" }}
                onClick={confirmarPerdaGestacional}
              >
                Sim, registrar perda gestacional
              </button>

              <button
                type="button"
                className="secondary-button"
                style={{ width: "100%" }}
                onClick={() => executarCancelamentoSimples(lembreteParaCancelarParto)}
              >
                Não, apenas cancelar lembrete
              </button>

              <button
                type="button"
                className="secondary-button"
                style={{ width: "100%", border: "none" }}
                onClick={() => setLembreteParaCancelarParto(null)}
              >
                Voltar
              </button>

            </div>

          </div>

        </div>

      )}

    </main>
  );
}


/* ==========================================
   FUNÇÕES AUXILIARES
   ========================================== */

function normalizarClasse(
  value?: string
): string {
  return (
    value
      ?.trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        ""
      )
      .replace(
        /\s+/g,
        "-"
      ) ?? ""
  );
}

function normalizarTexto(
  value?: string
): string {
  return (
    value
      ?.trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        ""
      ) ?? ""
  );
}

function calcularDiasRestantes(
  dataPrevista: string
): number {
  const hoje =
    new Date();

  hoje.setHours(
    0,
    0,
    0,
    0
  );

  const prevista =
    new Date(
      `${dataPrevista}T00:00:00`
    );

  prevista.setHours(
    0,
    0,
    0,
    0
  );

  const diferenca =
    prevista.getTime() -
    hoje.getTime();

  return Math.round(
    diferenca /
      (
        1000 *
        60 *
        60 *
        24
      )
  );
}

function formatarDias(
  dias: number
): string {
  if (dias === 0) {
    return "Hoje";
  }

  if (dias > 0) {
    return `Faltam ${dias} dias`;
  }

  const atrasado =
    Math.abs(dias);

  return `Atrasado há ${atrasado} dias`;
}

function formatarData(
  data: string
): string {
  const partes =
    data.split("-");

  if (
    partes.length !== 3
  ) {
    return data;
  }

  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function calcularPrioridade(
  dias: number
): PrioridadeLembrete {
  if (dias <= 7) {
    return "Crítica";
  }

  if (dias <= 14) {
    return "Alta";
  }

  if (dias <= 30) {
    return "Média";
  }

  return "Baixa";
}