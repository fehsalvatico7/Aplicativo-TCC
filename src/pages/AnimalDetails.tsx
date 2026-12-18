
import {
  useEffect,
  useState,
} from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import { useLiveQuery } from "dexie-react-hooks";

import {
  ArrowLeft,
  Calendar,
  Dna,
  HeartPulse,
  Scale,
  X,
} from "lucide-react";

import { db } from "../database/db";

import { formatarData } from "../utils/date";
import { possuiControleReprodutivo } from "../utils/reproduction";

import AnimalAvatar from "../components/AnimalAvatar";

import "../styles/animalDetails.css";

const NOMES_DETALHES: Record<string, string> = {
  peso: "Peso",
  doenca: "Doença",
  tratamento: "Tratamento",
  medicamento: "Medicamento",
  dose: "Dose",
  responsavel: "Responsável",
  destino: "Destino",
  valor: "Valor",
  causa: "Causa do óbito",
  reprodutorId: "Identificação do reprodutor",
  metodo: "Método",
  resultado: "Resultado",
  quantidadeFilhotes: "Quantidade de filhotes",
  tipoPerda: "Tipo de perda",
  motivo: "Motivo",
  situacaoLactacao: "Situação da lactação",
  protocolo: "Protocolo",
  observacoes: "Observações",
};

export default function AnimalDetails() {
  const params = useParams();

  const id = Number(params.id);

  const navigate = useNavigate();

  const [fotoAberta, setFotoAberta] =
    useState(false);

  const [fotoUrl, setFotoUrl] =
    useState<string | null>(null);

  const animal = useLiveQuery(
    () => db.animals.get(id),
    [id]
  );

  const eventos = useLiveQuery(
    async () => {
      const lista = await db.eventos
        .where("animalId")
        .equals(id)
        .toArray();

      return lista.sort((a, b) =>
        (b.dataEvento ?? "").localeCompare(
          a.dataEvento ?? ""
        )
      );
    },
    [id],
    []
  );

  const parentes = useLiveQuery(
    () => db.animals.toArray(),
    [],
    []
  );

  useEffect(() => {
    if (
      !animal?.foto ||
      !(animal.foto instanceof Blob)
    ) {
      setFotoUrl(null);
      return;
    }

    const url = URL.createObjectURL(
      animal.foto
    );

    setFotoUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [animal?.foto]);

  useEffect(() => {
    if (!fotoAberta) {
      return;
    }

    function fecharComEsc(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        setFotoAberta(false);
      }
    }

    window.addEventListener(
      "keydown",
      fecharComEsc
    );

    return () => {
      window.removeEventListener(
        "keydown",
        fecharComEsc
      );
    };
  }, [fotoAberta]);

  if (animal === undefined) {
    return (
      <main className="page">
        <p>Carregando...</p>
      </main>
    );
  }

  if (!animal) {
    return (
      <main className="page">
        <h1>
          Animal não encontrado
        </h1>

        <button
          type="button"
          className="primary-button"
          onClick={() =>
            navigate("/animals")
          }
        >
          Voltar
        </button>
      </main>
    );
  }

  const mae = parentes.find(
    (item) =>
      item.id === animal.maeId
  );

  const pai = parentes.find(
    (item) =>
      item.id === animal.paiId
  );

  const filhos = parentes.filter(
    (item) =>
      item.maeId === id ||
      item.paiId === id
  );

  const pesos = eventos.filter(
    (evento) =>
      evento.tipoEvento ===
        "Pesagem" &&
      evento.detalhes?.peso != null
  );

  const possuiReproducao =
    possuiControleReprodutivo(
      animal
    );

  const situacaoGestacional =
    animal.situacaoGestacional ??
    "Não gestante";

  const situacaoLactacao =
    animal.situacaoLactacao ??
    "Seca";

  const possuiFoto =
    animal.foto instanceof Blob &&
    fotoUrl !== null;

  return (
    <>
      <main className="page">
        <button
          type="button"
          className="back-link"
          onClick={() =>
            navigate(-1)
          }
        >
          <ArrowLeft size={18} />
          Voltar
        </button>

        <section className="animal-hero">
          <div className="animal-hero-main">
            {possuiFoto ? (
              <button
                type="button"
                className="animal-photo-zoom-button"
                onClick={() =>
                  setFotoAberta(true)
                }
                title="Clique para ampliar a foto"
                aria-label={`Ampliar foto de ${animal.identificacao}`}
              >
                <AnimalAvatar
                  animal={animal}
                  size={120}
                />

                <span className="animal-photo-zoom-hint">
                  Clique para ampliar
                </span>
              </button>
            ) : (
              <AnimalAvatar
                animal={animal}
                size={120}
              />
            )}

            <div className="animal-hero-info">
              <span className="eyebrow">
                Ficha individual
              </span>

              <h1>
                {animal.identificacao}
              </h1>

              <p>
                {animal.especie}
                {" • "}
                {animal.raca ||
                  "Sem raça"}
              </p>
            </div>
          </div>

          <div className="hero-badges">
            <span
              className={`badge status-${normalizarClasse(
                animal.status
              )}`}
            >
              {animal.status}
            </span>

            {possuiReproducao && (
              <>
                <span
                  className={`reproduction-badge gestacao-${normalizarClasse(
                    situacaoGestacional
                  )}`}
                >
                  {situacaoGestacional}
                </span>

                <span
                  className={`reproduction-badge lactacao-${normalizarClasse(
                    situacaoLactacao
                  )}`}
                >
                  {situacaoLactacao ===
                  "Lactante"
                    ? "🥛 Lactante"
                    : "Seca"}
                </span>
              </>
            )}
          </div>
        </section>

        <div className="details-grid">
          <section className="panel">
            <div className="panel-heading">
              <h2>
                Dados gerais
              </h2>
            </div>

            <dl className="data-list">
              <Item
                t="Sexo"
                v={animal.sexo}
              />

              <Item
                t="Nascimento"
                v={
                  animal.dataNascimento
                    ? formatarData(
                        animal.dataNascimento
                      )
                    : undefined
                }
              />

              <Item
                t="Peso atual"
                v={
                  animal.peso != null
                    ? `${animal.peso} kg`
                    : undefined
                }
              />

              <Item
                t="Origem"
                v={animal.origem}
              />

              <Item
                t="Localização"
                v={animal.localizacao}
              />
            </dl>
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>
                <Dna size={20} />
                Genealogia
              </h2>
            </div>

            <dl className="data-list">
              <Item
                t="Mãe"
                v={mae?.identificacao}
              />

              <Item
                t="Pai"
                v={pai?.identificacao}
              />

              <Item
                t="Descendentes"
                v={String(
                  filhos.length
                )}
              />
            </dl>

            {filhos.length > 0 && (
              <div className="related-list">
                {filhos.map(
                  (filho) => (
                    <Link
                      className="related-link"
                      to={`/animals/${filho.id}`}
                      key={filho.id}
                    >
                      {filho.identificacao}
                    </Link>
                  )
                )}
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>
                <HeartPulse size={20} />
                Reprodução
              </h2>
            </div>

            {possuiReproducao ? (
              <div className="reproduction-details">
                <div className="reproduction-detail-item">
                  <span>
                    Situação gestacional
                  </span>

                  <strong>
                    {situacaoGestacional}
                  </strong>
                </div>

                <div className="reproduction-detail-item">
                  <span>
                    Lactação
                  </span>

                  <strong>
                    {situacaoLactacao}
                  </strong>
                </div>

                <p>
                  Atualizado
                  automaticamente
                  pelos eventos
                  reprodutivos.
                </p>
              </div>
            ) : (
              <p className="table-secondary">
                Controle reprodutivo
                detalhado não aplicável
                para este animal.
              </p>
            )}
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>
                <Scale size={20} />
                Peso
              </h2>
            </div>

            <strong className="big-state">
              {animal.peso != null
                ? `${animal.peso} kg`
                : "Sem registro"}
            </strong>

            <p>
              {pesos.length}{" "}
              {pesos.length === 1
                ? "pesagem"
                : "pesagens"}{" "}
              no histórico.
            </p>
          </section>
        </div>

        <section className="panel">
          <div className="panel-heading">
            <h2>
              <Calendar size={20} />
              Timeline de eventos
            </h2>
          </div>

          {eventos.length === 0 ? (
            <div className="animal-empty-section">
              Nenhum evento
              registrado para este
              animal.
            </div>
          ) : (
            <div className="timeline">
              {eventos.map((evento) => {
                const detalhes = Object.entries(
                  evento.detalhes ?? {}
                ).filter(
                  ([, valor]) =>
                    valor !== undefined &&
                    valor !== null &&
                    valor !== ""
                );

                return (
                  <div
                    className="timeline-item"
                    key={evento.id}
                  >
                    <span className="timeline-dot" />

                    <div>
                      <strong>
                        {evento.tipoEvento}
                      </strong>

                      <p>
                        {formatarData(
                          evento.dataEvento
                        )}

                        {evento.descricao
                          ? ` • ${evento.descricao}`
                          : ""}
                      </p>

                      {detalhes.length > 0 && (
                        <div
                          style={{
                            marginTop: "10px",
                            padding: "12px",
                            borderRadius: "8px",
                            background: "var(--surface-color, #f5f5f5)",
                          }}
                        >
                          {detalhes.map(
                            ([chave, valor]) => (
                              <p
                                key={chave}
                                style={{
                                  margin: "5px 0",
                                }}
                              >
                                <strong>
                                  {NOMES_DETALHES[chave] ||
                                    chave}:
                                </strong>{" "}
                                {String(valor)}
                              </p>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {animal.observacoes && (
          <section className="panel">
            <div className="panel-heading">
              <h2>
                Observações
              </h2>
            </div>

            <p>
              {animal.observacoes}
            </p>
          </section>
        )}
      </main>

      {fotoAberta &&
        possuiFoto && (
          <div
            className="animal-photo-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Foto ampliada de ${animal.identificacao}`}
            onClick={() =>
              setFotoAberta(false)
            }
          >
            <div
              className="animal-photo-modal-content"
              onClick={(event) =>
                event.stopPropagation()
              }
            >
              <button
                type="button"
                className="animal-photo-modal-close"
                onClick={() =>
                  setFotoAberta(false)
                }
                aria-label="Fechar foto"
                title="Fechar"
              >
                <X size={22} />
              </button>

              <img
                src={fotoUrl}
                alt={`Foto ampliada de ${animal.identificacao}`}
                className="animal-photo-expanded"
              />

              <div className="animal-photo-modal-caption">
                <strong>
                  {animal.identificacao}
                </strong>

                <span>
                  {animal.especie}

                  {animal.raca
                    ? ` • ${animal.raca}`
                    : ""}
                </span>
              </div>
            </div>
          </div>
        )}
    </>
  );
}

function Item({
  t,
  v,
}: {
  t: string;
  v?: string;
}) {
  return (
    <div>
      <dt>{t}</dt>

      <dd>
        {v || "—"}
      </dd>
    </div>
  );
}

function normalizarClasse(
  value?: string
): string {
  return (
    value
      ?.trim()
      .toLocaleLowerCase(
        "pt-BR"
      )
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
