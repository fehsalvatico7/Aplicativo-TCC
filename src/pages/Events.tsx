import {
  useMemo,
  useState,
  type FormEvent,
} from "react";

import { useLiveQuery } from "dexie-react-hooks";

import {
  BellPlus,
  CalendarPlus,
} from "lucide-react";

import { db } from "../database/db";

import { eventService } from "../services/eventService";

import {
  TIPOS_EVENTO,
  type TipoEvento,
  type EventoDetalhes,
} from "../models/Evento";

import type {
  PrioridadeLembrete,
} from "../models/Lembrete";

import { ESPECIES } from "../utils/especies";
import { hojeISO } from "../utils/date";

import {
  possuiControleReprodutivo,
} from "../utils/reproduction";

import "../styles/events.css";

/* =========================================================
   AUXILIARES
   ========================================================= */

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

function ehFemea(
  sexo?: string
): boolean {
  return (
    normalizarTexto(sexo) ===
    "femea"
  );
}

/* =========================================================
   COMPONENTE PRINCIPAL
   ========================================================= */

export default function Events() {
  /* -------------------------------------------------------
     EVENTO
     ------------------------------------------------------- */

  const [especie, setEspecie] =
    useState("");

  const [animalId, setAnimalId] =
    useState("");

  const [tipo, setTipo] =
    useState<TipoEvento | "">("");

  const [data, setData] =
    useState(hojeISO());

  const [descricao, setDescricao] =
    useState("");

  const [detalhes, setDetalhes] =
    useState<Record<string, string>>(
      {}
    );

  const [msg, setMsg] =
    useState<{
      type:
        | "ok"
        | "error";
      text: string;
    } | null>(null);

  /* -------------------------------------------------------
     LEMBRETE
     ------------------------------------------------------- */

  const [
    mostrarLembrete,
    setMostrarLembrete,
  ] = useState(false);

  const [
    lembreteAnimalId,
    setLembreteAnimalId,
  ] = useState("");

  const [
    lembreteTitulo,
    setLembreteTitulo,
  ] = useState("");

  const [
    lembreteDescricao,
    setLembreteDescricao,
  ] = useState("");

  const [
    lembreteData,
    setLembreteData,
  ] = useState(hojeISO());

  const [
    lembretePrioridade,
    setLembretePrioridade,
  ] =
    useState<PrioridadeLembrete>(
      "Média"
    );

  const [
    lembreteMsg,
    setLembreteMsg,
  ] = useState<{
    type:
      | "ok"
      | "error";
    text: string;
  } | null>(null);

  /* -------------------------------------------------------
     ANIMAIS
     ------------------------------------------------------- */

  const animals =
    useLiveQuery(
      () =>
        db.animals
          .where("status")
          .equals("Ativo")
          .toArray(),
      [],
      []
    );

  /* -------------------------------------------------------
     ANIMAIS FILTRADOS
     ------------------------------------------------------- */

  const animaisFiltrados =
    useMemo(
      () =>
        animals.filter(
          (animal) =>
            !especie ||
            animal.especie ===
              especie
        ),
      [
        animals,
        especie,
      ]
    );

  /* -------------------------------------------------------
     ANIMAL DO EVENTO
     ------------------------------------------------------- */

  const animalSelecionado =
    useMemo(
      () =>
        animals.find(
          (animal) =>
            animal.id ===
            Number(animalId)
        ),
      [
        animals,
        animalId,
      ]
    );

  /* -------------------------------------------------------
     TIPOS DISPONÍVEIS
     ------------------------------------------------------- */

  const tiposDisponiveis =
    useMemo(() => {
      if (!animalSelecionado) {
        return [];
      }

      const femea =
        ehFemea(
          animalSelecionado.sexo
        );

      const bovinoFemea =
        possuiControleReprodutivo(
          animalSelecionado
        );

      return TIPOS_EVENTO.filter(
        (evento) => {
          /*
           * Reprodução somente para
           * fêmeas.
           */
          if (
            [
              "Inseminação",
              "Confirmação de Gestação",
              "Parto",
              "Perda Gestacional",
            ].includes(evento) &&
            !femea
          ) {
            return false;
          }

          /*
           * Lactação somente para
           * bovinas fêmeas.
           */
          if (
            [
              "Ajuste de Lactação",
              "Indução de Lactação",
            ].includes(evento) &&
            !bovinoFemea
          ) {
            return false;
          }

          return true;
        }
      );
    }, [
      animalSelecionado,
    ]);

  /* =========================================================
     EVENTO
     ========================================================= */

  function atualizarDetalhe(
    key: string,
    value: string
  ) {
    setDetalhes(
      (atual) => ({
        ...atual,
        [key]: value,
      })
    );
  }

  async function submitEvento(
    event: FormEvent
  ) {
    event.preventDefault();

    setMsg(null);

    if (!animalSelecionado) {
      setMsg({
        type: "error",
        text:
          "Selecione um animal.",
      });

      return;
    }

    if (!tipo) {
      setMsg({
        type: "error",
        text:
          "Selecione um tipo de evento.",
      });

      return;
    }

    if (
      tipo ===
        "Ajuste de Lactação" &&
      !detalhes
        .situacaoLactacao
    ) {
      setMsg({
        type: "error",
        text:
          "Selecione a situação de lactação.",
      });

      return;
    }

    try {
      await eventService.registrar(
        {
          animalId:
            Number(animalId),

          tipoEvento:
            tipo,

          dataEvento:
            data,

          descricao:
            descricao.trim(),

          detalhes:
            normalizarDetalhes(
              detalhes
            ),
        }
      );

      setMsg({
        type: "ok",
        text:
          "Evento registrado com sucesso.",
      });

      setTipo("");
      setDescricao("");
      setDetalhes({});
    } catch (error) {
      setMsg({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Erro ao registrar evento.",
      });
    }
  }

  /* =========================================================
     LEMBRETE MANUAL
     ========================================================= */

  async function criarLembrete(
    event: FormEvent
  ) {
    event.preventDefault();

    setLembreteMsg(null);

    if (!lembreteAnimalId) {
      setLembreteMsg({
        type: "error",
        text:
          "Selecione um animal.",
      });

      return;
    }

    if (
      !lembreteTitulo.trim()
    ) {
      setLembreteMsg({
        type: "error",
        text:
          "Informe o lembrete.",
      });

      return;
    }

    if (!lembreteData) {
      setLembreteMsg({
        type: "error",
        text:
          "Informe a data.",
      });

      return;
    }

    try {
      const animal =
        animals.find(
          (item) =>
            item.id ===
            Number(
              lembreteAnimalId
            )
        );

      if (!animal) {
        throw new Error(
          "Animal não encontrado."
        );
      }

      const agora =
        new Date().toISOString();

      await db.lembretes.add({
        animalId:
          animal.id!,

        tipo:
          "Lembrete",

        titulo:
          lembreteTitulo.trim(),

        descricao:
          lembreteDescricao.trim(),

        prioridade:
          lembretePrioridade,

        dataPrevista:
          lembreteData,

        status:
          "Pendente",

        origem:
          "Manual",

        concluido:
          false,

        dataCadastro:
          agora,

        dataAtualizacao:
          agora,
      });

      setLembreteMsg({
        type: "ok",
        text:
          "Lembrete criado com sucesso.",
      });

      setLembreteTitulo("");
      setLembreteDescricao("");
      setLembreteData(
        hojeISO()
      );
      setLembretePrioridade(
        "Média"
      );

      /*
       * Mantemos o animal selecionado
       * para facilitar o cadastro de
       * vários lembretes para o mesmo animal.
       */
    } catch (error) {
      setLembreteMsg({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Erro ao criar lembrete.",
      });
    }
  }

  /* =========================================================
     RENDER
     ========================================================= */

  return (
    <main className="page">
      {/* =====================================================
          CABEÇALHO
          ===================================================== */}

      <div className="page-header">
        <div>
          <span className="eyebrow">
            Fluxo operacional
          </span>

          <h1>
            Eventos
          </h1>

          <p>
            Registre acontecimentos
            dos animais ou crie
            lembretes para tarefas
            futuras.
          </p>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={() =>
            setMostrarLembrete(
              (valor) => !valor
            )
          }
        >
          <BellPlus size={18} />

          {mostrarLembrete
            ? "Fechar lembrete"
            : "Novo lembrete"}
        </button>
      </div>

      {/* =====================================================
          LEMBRETE MANUAL
          ===================================================== */}

      {mostrarLembrete && (
        <form
          className="form-card event-reminder-card"
          onSubmit={
            criarLembrete
          }
        >
          <div className="event-reminder-header">
            <div className="event-reminder-icon">
              <CalendarPlus
                size={22}
              />
            </div>

            <div>
              <span className="eyebrow">
                Agenda
              </span>

              <h2>
                Criar lembrete
              </h2>

              <p>
                Crie uma tarefa
                futura sem
                alterar o
                histórico do
                animal.
              </p>
            </div>
          </div>

          {lembreteMsg && (
            <div
              className={
                lembreteMsg.type ===
                "ok"
                  ? "form-success"
                  : "form-error"
              }
            >
              {
                lembreteMsg.text
              }
            </div>
          )}

          <div className="form-grid">
            <Field
              label="Animal *"
            >
              <select
                required
                value={
                  lembreteAnimalId
                }
                onChange={(
                  event
                ) =>
                  setLembreteAnimalId(
                    event.target.value
                  )
                }
              >
                <option value="">
                  Selecione o animal
                </option>

                {animals.map(
                  (animal) => (
                    <option
                      key={
                        animal.id
                      }
                      value={
                        animal.id
                      }
                    >
                      {
                        animal.identificacao
                      }{" "}
                      —{" "}
                      {
                        animal.especie
                      }
                    </option>
                  )
                )}
              </select>
            </Field>

            <Field
              label="Lembrete *"
            >
              <input
                required
                value={
                  lembreteTitulo
                }
                onChange={(
                  event
                ) =>
                  setLembreteTitulo(
                    event.target.value
                  )
                }
                placeholder="Ex.: Aplicar vacina"
              />
            </Field>

            <Field
              label="Data *"
            >
              <input
                required
                type="date"
                value={
                  lembreteData
                }
                onChange={(
                  event
                ) =>
                  setLembreteData(
                    event.target.value
                  )
                }
              />
            </Field>

            <Field
              label="Prioridade"
            >
              <select
                value={
                  lembretePrioridade
                }
                onChange={(
                  event
                ) =>
                  setLembretePrioridade(
                    event.target
                      .value as PrioridadeLembrete
                  )
                }
              >
                <option value="Baixa">
                  Baixa
                </option>

                <option value="Média">
                  Média
                </option>

                <option value="Alta">
                  Alta
                </option>

                <option value="Crítica">
                  Crítica
                </option>
              </select>
            </Field>
          </div>

          <Field
            label="Descrição"
          >
            <textarea
              rows={3}
              value={
                lembreteDescricao
              }
              onChange={(
                event
              ) =>
                setLembreteDescricao(
                  event.target.value
                )
              }
              placeholder="Descreva o que precisa ser feito..."
            />
          </Field>

          <div className="form-actions">
            <button
              type="submit"
              className="primary-button"
            >
              <BellPlus size={17} />

              Criar lembrete
            </button>
          </div>
        </form>
      )}

      {/* =====================================================
          REGISTRO DE EVENTO
          ===================================================== */}

      <form
        className="form-card event-flow"
        onSubmit={submitEvento}
      >
        {msg && (
          <div
            className={
              msg.type === "ok"
                ? "form-success"
                : "form-error"
            }
          >
            {msg.text}
          </div>
        )}

        <div className="flow-steps">
          <span
            className={
              especie
                ? "done"
                : "active"
            }
          >
            1. Espécie
          </span>

          <span
            className={
              animalId
                ? "done"
                : especie
                ? "active"
                : ""
            }
          >
            2. Animal
          </span>

          <span
            className={
              tipo
                ? "done"
                : animalId
                ? "active"
                : ""
            }
          >
            3. Evento
          </span>

          <span
            className={
              tipo
                ? "active"
                : ""
            }
          >
            4. Dados
          </span>
        </div>

        <div className="form-grid">
          <Field
            label="Espécie *"
          >
            <select
              required
              value={especie}
              onChange={(
                event
              ) => {
                setEspecie(
                  event.target.value
                );

                setAnimalId(
                  ""
                );

                setTipo("");
                setDetalhes({});
              }}
            >
              <option value="">
                Selecione
              </option>

              {ESPECIES.map(
                (item) => (
                  <option
                    key={
                      item.nome
                    }
                    value={
                      item.nome
                    }
                  >
                    {item.nome}
                  </option>
                )
              )}
            </select>
          </Field>

          <Field
            label="Animal *"
          >
            <select
              required
              value={animalId}
              onChange={(
                event
              ) => {
                setAnimalId(
                  event.target.value
                );

                setTipo("");
                setDetalhes({});
              }}
              disabled={
                !especie
              }
            >
              <option value="">
                Selecione
              </option>

              {animaisFiltrados.map(
                (animal) => (
                  <option
                    key={
                      animal.id
                    }
                    value={
                      animal.id
                    }
                  >
                    {
                      animal.identificacao
                    }
                  </option>
                )
              )}
            </select>
          </Field>

          <Field
            label="Evento *"
          >
            <select
              required
              value={tipo}
              onChange={(
                event
              ) => {
                setTipo(
                  event.target
                    .value as TipoEvento
                );

                setDetalhes({});
              }}
              disabled={
                !animalSelecionado
              }
            >
              <option value="">
                Selecione
              </option>

              {tiposDisponiveis.map(
                (evento) => (
                  <option
                    key={evento}
                    value={evento}
                  >
                    {evento}
                  </option>
                )
              )}
            </select>
          </Field>

          <Field
            label="Data *"
          >
            <input
              required
              type="date"
              value={data}
              onChange={(
                event
              ) =>
                setData(
                  event.target.value
                )
              }
            />
          </Field>
        </div>

        {animalSelecionado &&
          possuiControleReprodutivo(
            animalSelecionado
          ) && (
            <div className="form-info">
              <strong>
                Controle reprodutivo
              </strong>

              <span>
                Gestação:{" "}
                {animalSelecionado
                  .situacaoGestacional ??
                  "Não gestante"}

                {" • "}

                Lactação:{" "}
                {animalSelecionado
                  .situacaoLactacao ??
                  "Seca"}
              </span>
            </div>
          )}

        {tipo && (
          <DynamicFields
            tipo={tipo}
            values={detalhes}
            setValue={
              atualizarDetalhe
            }
          />
        )}

        <Field
          label="Observações gerais"
        >
          <textarea
            rows={4}
            value={descricao}
            onChange={(
              event
            ) =>
              setDescricao(
                event.target.value
              )
            }
            placeholder="Informações adicionais sobre o evento..."
          />
        </Field>

        <div className="form-actions">
          <button
            type="submit"
            className="primary-button"
            disabled={!tipo}
          >
            Registrar evento
          </button>
        </div>
      </form>
    </main>
  );
}

/* =========================================================
   CAMPOS DINÂMICOS
   ========================================================= */

function DynamicFields({
  tipo,
  values,
  setValue,
}: {
  tipo: TipoEvento;

  values: Record<
    string,
    string
  >;

  setValue: (
    key: string,
    value: string
  ) => void;
}) {
  /* -------------------------------------------------------
     AJUSTE DE LACTAÇÃO
     ------------------------------------------------------- */

  if (
    tipo ===
    "Ajuste de Lactação"
  ) {
    return (
      <div className="form-section">
        <h2>
          Ajuste de lactação
        </h2>

        <div className="form-grid">
          <Field
            label="Situação de lactação *"
          >
            <select
              required
              value={
                values
                  .situacaoLactacao ??
                ""
              }
              onChange={(
                event
              ) =>
                setValue(
                  "situacaoLactacao",
                  event.target
                    .value
                )
              }
            >
              <option value="">
                Selecione
              </option>

              <option value="Lactante">
                Lactante
              </option>

              <option value="Seca">
                Seca
              </option>
            </select>
          </Field>

          <Field
            label="Motivo do ajuste"
          >
            <input
              value={
                values
                  .observacoes ??
                ""
              }
              onChange={(
                event
              ) =>
                setValue(
                  "observacoes",
                  event.target
                    .value
                )
              }
              placeholder="Ex.: ajuste manual do estado"
            />
          </Field>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------
     INDUÇÃO DE LACTAÇÃO
     ------------------------------------------------------- */

  if (
    tipo ===
    "Indução de Lactação"
  ) {
    return (
      <div className="form-section">
        <h2>
          Indução de lactação
        </h2>

        <div className="form-grid">
          <Field
            label="Protocolo utilizado"
          >
            <input
              value={
                values.protocolo ??
                ""
              }
              onChange={(
                event
              ) =>
                setValue(
                  "protocolo",
                  event.target
                    .value
                )
              }
              placeholder="Ex.: protocolo hormonal"
            />
          </Field>

          <Field
            label="Responsável"
          >
            <input
              value={
                values.responsavel ??
                ""
              }
              onChange={(
                event
              ) =>
                setValue(
                  "responsavel",
                  event.target
                    .value
                )
              }
              placeholder="Nome do responsável"
            />
          </Field>
        </div>

        <div className="form-info">
          <strong>
            Resultado automático
          </strong>

          <span>
            Ao registrar este
            evento, a situação
            de lactação será
            alterada para
            <strong>
              {" "}
              Lactante
            </strong>
            .
          </span>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------
     PERDA GESTACIONAL
     ------------------------------------------------------- */

  if (
    tipo ===
    "Perda Gestacional"
  ) {
    return (
      <div className="form-section">
        <h2>
          Perda gestacional
        </h2>

        <div className="form-grid">
          <Field
            label="Tipo de perda *"
          >
            <select
              required
              value={
                values.tipoPerda ??
                ""
              }
              onChange={(
                event
              ) =>
                setValue(
                  "tipoPerda",
                  event.target
                    .value
                )
              }
            >
              <option value="">
                Selecione
              </option>

              <option value="Aborto">
                Aborto
              </option>

              <option value="Perda de cria">
                Perda de cria
              </option>
            </select>
          </Field>

          <Field
            label="Motivo / observação"
          >
            <input
              value={
                values.motivo ??
                ""
              }
              onChange={(
                event
              ) =>
                setValue(
                  "motivo",
                  event.target
                    .value
                )
              }
              placeholder="Opcional"
            />
          </Field>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------
     CAMPOS DOS DEMAIS EVENTOS
     ------------------------------------------------------- */

  const fields: Partial<
    Record<
      TipoEvento,
      [
        string,
        string,
        string?
      ][]
    >
  > = {
    Vacinação: [
      [
        "produto",
        "Vacina",
      ],
      [
        "dose",
        "Dose",
      ],
      [
        "responsavel",
        "Responsável",
      ],
    ],

    Pesagem: [
      [
        "peso",
        "Peso (kg)",
        "number",
      ],
    ],

    Doença: [
      [
        "doenca",
        "Doença / problema",
      ],
      [
        "tratamento",
        "Tratamento realizado",
      ],
      [
        "medicamento",
        "Medicamento",
      ],
      [
        "responsavel",
        "Responsável",
      ],
    ],

    Transferência: [
      [
        "destino",
        "Destino",
      ],
    ],

    Venda: [
      [
        "valor",
        "Valor",
        "number",
      ],
      [
        "destino",
        "Comprador / destino",
      ],
    ],

    Óbito: [
      [
        "causa",
        "Causa",
      ],
    ],

    Inseminação: [
      [
        "reprodutorId",
        "Identificação do reprodutor",
      ],
      [
        "metodo",
        "Método",
      ],
    ],

    "Confirmação de Gestação": [
      [
        "resultado",
        "Método / resultado",
      ],
    ],

    Parto: [
      [
        "quantidadeFilhotes",
        "Quantidade de filhotes",
        "number",
      ],
    ],

    Outro: [
      [
        "observacoes",
        "Detalhes",
      ],
    ],
  };

  const eventFields =
    fields[tipo] ?? [];

  if (
    eventFields.length === 0
  ) {
    return (
      <div className="form-section">
        <h2>
          Dados do evento
        </h2>

        <p>
          Este evento não
          exige informações
          adicionais.
        </p>
      </div>
    );
  }

  return (
    <div className="form-section">
      <h2>
        Dados do evento
      </h2>

      <div className="form-grid">
        {eventFields.map(
          ([
            key,
            label,
            type,
          ]) => (
            <Field
              label={label}
              key={key}
            >
              <input
                type={
                  type ??
                  "text"
                }
                value={
                  values[key] ??
                  ""
                }
                onChange={(
                  event
                ) =>
                  setValue(
                    key,
                    event.target
                      .value
                  )
                }
              />
            </Field>
          )
        )}
      </div>
    </div>
  );
}

/* =========================================================
   FIELD
   ========================================================= */

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>

      {children}
    </label>
  );
}

/* =========================================================
   NORMALIZAR DETALHES
   ========================================================= */

function normalizarDetalhes(
  valores: Record<
    string,
    string
  >
): EventoDetalhes {
  const detalhes: EventoDetalhes =
    {};

  Object.entries(
    valores
  ).forEach(
    ([key, value]) => {
      if (
        value === undefined ||
        value === ""
      ) {
        return;
      }

      if (
        key === "peso" ||
        key === "quantidadeFilhotes"
      ) {
        const numero =
          Number(value);

        if (
          Number.isFinite(
            numero
          )
        ) {
          (
            detalhes as Record<
              string,
              unknown
            >
          )[key] = numero;
        }

        return;
      }

      (
        detalhes as Record<
          string,
          unknown
        >
      )[key] = value;
    }
  );

  return detalhes;
}