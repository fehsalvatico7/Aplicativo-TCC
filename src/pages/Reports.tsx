import {
  useMemo,
  useState,
} from "react";

import { useLiveQuery } from "dexie-react-hooks";

import {
  BarChart3,
  CalendarDays,
  PawPrint,
  Printer,
} from "lucide-react";

import { db } from "../database/db";

import { formatarData } from "../utils/date";

import {
  possuiControleReprodutivo,
} from "../utils/reproduction";

import type { Animal } from "../models/Animal";
import type { Evento } from "../models/Evento";

import "../styles/reports.css";


type TipoRelatorio =
  | "rebanho"
  | "eventos";


export default function Reports() {
  const [
    tipoRelatorio,
    setTipoRelatorio,
  ] = useState<TipoRelatorio>(
    "rebanho"
  );


  const [
    especie,
    setEspecie,
  ] = useState("Todas");


  const [
    status,
    setStatus,
  ] = useState("Ativo");


  const [
    dataInicio,
    setDataInicio,
  ] = useState("");


  const [
    dataFim,
    setDataFim,
  ] = useState("");


  const animals = useLiveQuery(
    () => db.animals.toArray(),
    [],
    []
  );


  const eventos = useLiveQuery(
    () => db.eventos.toArray(),
    [],
    []
  );


  const lembretes = useLiveQuery(
    () => db.lembretes.toArray(),
    [],
    []
  );


  /*
   * ==========================================================
   * LISTA DE ESPÉCIES
   * ==========================================================
   */

  const especies = useMemo(() => {
    return Array.from(
      new Set(
        animals
          .map(
            (animal) =>
              animal.especie
          )
          .filter(Boolean)
      )
    ).sort((a, b) =>
      a.localeCompare(
        b,
        "pt-BR"
      )
    );
  }, [animals]);


  /*
   * ==========================================================
   * ANIMAIS CONFORME OS FILTROS
   * ==========================================================
   */

  const animaisFiltrados =
    useMemo(() => {
      return animals
        .filter((animal) => {
          const especieOk =
            especie === "Todas" ||
            animal.especie === especie;


          const statusOk =
            status === "Todos" ||
            animal.status === status;


          return (
            especieOk &&
            statusOk
          );
        })
        .sort((a, b) =>
          (
            a.identificacao ??
            ""
          ).localeCompare(
            b.identificacao ??
              "",
            "pt-BR"
          )
        );
    }, [
      animals,
      especie,
      status,
    ]);


  /*
   * ==========================================================
   * IDS DOS ANIMAIS FILTRADOS
   * ==========================================================
   */

  const idsAnimaisFiltrados =
    useMemo(() => {
      return new Set<number>(
        animaisFiltrados
          .filter(
            (
              animal
            ): animal is Animal & {
              id: number;
            } =>
              animal.id !==
              undefined
          )
          .map(
            (animal) =>
              animal.id
          )
      );
    }, [
      animaisFiltrados,
    ]);


  /*
   * ==========================================================
   * EVENTOS CONFORME OS FILTROS
   * ==========================================================
   */

  const eventosFiltrados =
    useMemo(() => {
      return eventos
        .filter((evento) => {
          if (
            !idsAnimaisFiltrados.has(
              evento.animalId
            )
          ) {
            return false;
          }


          if (
            dataInicio &&
            evento.dataEvento <
              dataInicio
          ) {
            return false;
          }


          if (
            dataFim &&
            evento.dataEvento >
              dataFim
          ) {
            return false;
          }


          return true;
        })
        .sort((a, b) =>
          (
            b.dataEvento ??
            ""
          ).localeCompare(
            a.dataEvento ??
              ""
          )
        );
    }, [
      eventos,
      idsAnimaisFiltrados,
      dataInicio,
      dataFim,
    ]);


  /*
   * ==========================================================
   * MAPA DOS ANIMAIS PELO ID
   * ==========================================================
   */

  const animalMap = useMemo(() => {
    const mapa = new Map<number, Animal>();

    animals.forEach((animal) => {
      if (animal.id !== undefined) {
        mapa.set(animal.id, animal);
      }
    });

    return mapa;
  }, [animals]);


  /*
   * ==========================================================
   * DATA DA ÚLTIMA SECAGEM DE CADA VACA
   * ==========================================================
   *
   * A secagem é registrada através do evento:
   *
   * "Ajuste de Lactação"
   *
   * quando:
   *
   * detalhes.situacaoLactacao === "Seca"
   *
   * Também mantemos suporte ao antigo evento
   * "Secagem", caso existam registros antigos.
   */

const dataSecagemMap = useMemo(() => {
  const mapa = new Map<number, string>();

  eventos.forEach((evento) => {
    if (
      evento.animalId === undefined ||
      !evento.dataEvento
    ) {
      return;
    }

    const ehSecagem =
      evento.tipoEvento === "Ajuste de Lactação" &&
      evento.detalhes?.situacaoLactacao === "Seca";

    if (!ehSecagem) {
      return;
    }

    const dataAtual = mapa.get(evento.animalId);

    // Guarda somente a secagem mais recente
    if (
      !dataAtual ||
      evento.dataEvento > dataAtual
    ) {
      mapa.set(
        evento.animalId,
        evento.dataEvento
      );
    }
  });

  return mapa;
}, [eventos]);


  /*
   * ==========================================================
   * INDICADORES
   * ==========================================================
   */

  const totalAtivos =
    animaisFiltrados.filter(
      (animal) =>
        animal.status ===
        "Ativo"
    ).length;


  const totalFemeas =
    animaisFiltrados.filter(
      (animal) =>
        animal.sexo ===
        "Fêmea"
    ).length;


  const totalMachos =
    animaisFiltrados.filter(
      (animal) =>
        animal.sexo ===
        "Macho"
    ).length;


  const totalPrenhes =
    animaisFiltrados.filter(
      (animal) =>
        animal
          .situacaoGestacional ===
        "Prenha"
    ).length;


  const totalLactantes =
    animaisFiltrados.filter(
      (animal) =>
        possuiControleReprodutivo(
          animal
        ) &&
        animal
          .situacaoLactacao ===
          "Lactante"
    ).length;


  /*
   * Vacas que possuem controle reprodutivo.
   */

  const vacasComControle =
    animaisFiltrados.filter(
      (animal) =>
        possuiControleReprodutivo(
          animal
        )
    );


  /*
   * Quantidade de vacas secas
   */

  const totalVacasSecas =
    vacasComControle.filter(
      (animal) =>
        animal.situacaoLactacao ===
        "Seca"
    ).length;


  /*
   * Percentual de vacas secas
   */

  const percentualVacasSecas =
    vacasComControle.length >
    0
      ? (
          totalVacasSecas /
          vacasComControle.length
        ) *
        100
      : 0;


  /*
   * ==========================================================
   * LEMBRETES PENDENTES
   * ==========================================================
   */

  const lembretesPendentes =
    lembretes.filter(
      (lembrete) =>
        lembrete.status ===
          "Pendente" &&
        (
          !lembrete.animalId ||
          idsAnimaisFiltrados.has(
            lembrete.animalId
          )
        )
    ).length;


  /*
   * ==========================================================
   * IMPRIMIR
   * ==========================================================
   */

  function imprimir() {
    window.print();
  }


  return (
    <main className="page reports-page">

      {/* ======================================================
          CABEÇALHO
          ====================================================== */}

      <div className="page-header no-print">

        <div>

          <span className="eyebrow">
            Gestão e análise
          </span>


          <h1>
            Relatórios
          </h1>


          <p>
            Consulte e imprima
            informações do rebanho
            e do histórico de
            eventos.
          </p>

        </div>


        <button
          type="button"
          className="primary-button"
          onClick={imprimir}
        >
          <Printer size={17} />

          Imprimir relatório
        </button>

      </div>


      {/* ======================================================
          ABAS
          ====================================================== */}

      <section className="report-type-tabs no-print">

        <button
          type="button"
          className={
            tipoRelatorio ===
            "rebanho"
              ? "report-tab active"
              : "report-tab"
          }
          onClick={() =>
            setTipoRelatorio(
              "rebanho"
            )
          }
        >
          <PawPrint
            size={18}
          />

          Rebanho
        </button>


        <button
          type="button"
          className={
            tipoRelatorio ===
            "eventos"
              ? "report-tab active"
              : "report-tab"
          }
          onClick={() =>
            setTipoRelatorio(
              "eventos"
            )
          }
        >
          <CalendarDays
            size={18}
          />

          Eventos
        </button>

      </section>


      {/* ======================================================
          FILTROS
          ====================================================== */}

      <section className="reports-filters no-print">

        <div className="field">

          <span>
            Espécie
          </span>


          <select
            value={especie}
            onChange={(event) =>
              setEspecie(
                event.target.value
              )
            }
          >

            <option value="Todas">
              Todas
            </option>


            {especies.map(
              (item) => (
                <option
                  key={item}
                  value={item}
                >
                  {item}
                </option>
              )
            )}

          </select>

        </div>


        <div className="field">

          <span>
            Status
          </span>


          <select
            value={status}
            onChange={(event) =>
              setStatus(
                event.target.value
              )
            }
          >

            <option value="Todos">
              Todos
            </option>


            <option value="Ativo">
              Ativo
            </option>


            <option value="Vendido">
              Vendido
            </option>


            <option value="Transferido">
              Transferido
            </option>


            <option value="Óbito">
              Óbito
            </option>

          </select>

        </div>


        {tipoRelatorio ===
          "eventos" && (
          <>

            <div className="field">

              <span>
                Data inicial
              </span>


              <input
                type="date"
                value={
                  dataInicio
                }
                onChange={(
                  event
                ) =>
                  setDataInicio(
                    event.target
                      .value
                  )
                }
              />

            </div>


            <div className="field">

              <span>
                Data final
              </span>


              <input
                type="date"
                value={
                  dataFim
                }
                onChange={(
                  event
                ) =>
                  setDataFim(
                    event.target
                      .value
                  )
                }
              />

            </div>

          </>
        )}

      </section>


      {/* ======================================================
          CARDS DA TELA
          ====================================================== */}

      <section className="reports-summary no-print">

        <SummaryCard
          icon={
            <PawPrint
              size={20}
            />
          }
          label="Animais"
          value={
            animaisFiltrados.length
          }
        />


        <SummaryCard
          icon={
            <PawPrint
              size={20}
            />
          }
          label="Ativos"
          value={
            totalAtivos
          }
        />


        <SummaryCard
          icon={
            <PawPrint
              size={20}
            />
          }
          label="Fêmeas"
          value={
            totalFemeas
          }
        />


        <SummaryCard
          icon={
            <PawPrint
              size={20}
            />
          }
          label="Machos"
          value={
            totalMachos
          }
        />


        <SummaryCard
          icon={
            <BarChart3
              size={20}
            />
          }
          label="Prenhes"
          value={
            totalPrenhes
          }
        />


        <SummaryCard
          icon={
            <BarChart3
              size={20}
            />
          }
          label="Lactantes"
          value={
            totalLactantes
          }
        />


        <SummaryCard
          icon={
            <CalendarDays
              size={20}
            />
          }
          label="Vacas secas"
          value={
            totalVacasSecas
          }
        />


        <SummaryCard
          icon={
            <BarChart3
              size={20}
            />
          }
          label="Vacas secas (%)"
          value={`${percentualVacasSecas.toFixed(
            1
          )}%`}
        />


        <SummaryCard
          icon={
            <CalendarDays
              size={20}
            />
          }
          label="Alertas"
          value={
            lembretesPendentes
          }
        />

      </section>


      {/* ======================================================
          RELATÓRIO
          ====================================================== */}

      {tipoRelatorio ===
        "rebanho" ? (

        <RelatorioRebanho
          animais={
            animaisFiltrados
          }
          especie={
            especie
          }
          status={
            status
          }
          vacasComControle={
            vacasComControle.length
          }
          totalVacasSecas={
            totalVacasSecas
          }
          percentualVacasSecas={
            percentualVacasSecas
          }
          dataSecagemMap={
            dataSecagemMap
          }
        />

      ) : (

        <RelatorioEventos
          eventos={
            eventosFiltrados
          }
          animalMap={
            animalMap
          }
          especie={
            especie
          }
          status={
            status
          }
          dataInicio={
            dataInicio
          }
          dataFim={
            dataFim
          }
        />

      )}

    </main>
  );
}


/* ============================================================
   RELATÓRIO DO REBANHO
   ============================================================ */

function RelatorioRebanho({
  animais,
  especie,
  status,
  vacasComControle,
  totalVacasSecas,
  percentualVacasSecas,
  dataSecagemMap,
}: {
  animais: Animal[];

  especie: string;

  status: string;

  vacasComControle: number;

  totalVacasSecas: number;

  percentualVacasSecas: number;

  dataSecagemMap: Map<
    number,
    string
  >;
}) {

  return (
    <section className="report-card printable-report">

      {/* ====================================================
          CABEÇALHO DO RELATÓRIO
          ==================================================== */}

      <div className="report-print-header">

        <span className="eyebrow">
          Relatório de rebanho
        </span>


        <h2>
          Animais da propriedade
        </h2>


        <div className="report-print-meta">

          <span>
            Espécie:{" "}
            <strong>
              {especie}
            </strong>
          </span>


          <span>
            Status:{" "}
            <strong>
              {status}
            </strong>
          </span>


          <span>
            Total:{" "}
            <strong>
              {animais.length}
            </strong>
          </span>

        </div>

      </div>


      {/* ====================================================
          RESUMO DE SECAGEM
          ==================================================== */}

      <div className="report-dry-summary">

        <div>

          <span>
            Vacas com controle
          </span>

          <strong>
            {vacasComControle}
          </strong>

        </div>


        <div>

          <span>
            Vacas secas
          </span>

          <strong>
            {totalVacasSecas}
          </strong>

        </div>


        <div>

          <span>
            Vacas secas (%)
          </span>

          <strong>
            {percentualVacasSecas.toFixed(
              1
            )}
            %
          </strong>

        </div>

      </div>


      {/* ====================================================
          TABELA
          ==================================================== */}

      <div className="table-container">

        <table className="report-table">

          <thead>

            <tr>

              <th>
                Identificação
              </th>


              <th>
                Espécie
              </th>


              <th>
                Raça
              </th>


              <th>
                Sexo
              </th>


              <th>
                Nascimento
              </th>


              <th>
                Peso
              </th>


              <th>
                Gestação
              </th>


              <th>
                Lactação
              </th>


              <th>
                Data da secagem
              </th>


              <th>
                Status
              </th>


              <th>
                Localização
              </th>

            </tr>

          </thead>


          <tbody>

            {animais.map(
              (animal) => {

                const controle =
                  possuiControleReprodutivo(
                    animal
                  );


                /*
                 * Busca a última secagem
                 * registrada para o animal.
                 */

                const dataSecagem =
                  animal.id !==
                  undefined
                    ? dataSecagemMap.get(
                        animal.id
                      )
                    : undefined;


                return (

                  <tr
                    key={
                      animal.id
                    }
                  >

                    <td>
                      <strong>
                        {
                          animal.identificacao
                        }
                      </strong>
                    </td>


                    <td>
                      {
                        animal.especie
                      }
                    </td>


                    <td>
                      {animal.raca ||
                        "—"}
                    </td>


                    <td>
                      {animal.sexo ||
                        "—"}
                    </td>


                    <td>
                      {animal
                        .dataNascimento
                        ? formatarData(
                            animal.dataNascimento
                          )
                        : "—"}
                    </td>


                    <td>
                      {animal.peso !=
                      null
                        ? `${animal.peso} kg`
                        : "—"}
                    </td>


                    <td>
                      {controle
                        ? animal
                            .situacaoGestacional ??
                          "Não gestante"
                        : "—"}
                    </td>


                    <td>
                      {controle
                        ? animal
                            .situacaoLactacao ??
                          "Seca"
                        : "—"}
                    </td>


                    {/* ==================================
                        DATA DA SECAGEM
                        ================================== */}

                    <td>
                      {controle &&
                      dataSecagem
                        ? formatarData(
                            dataSecagem
                          )
                        : "—"}
                    </td>


                    <td>
                      {
                        animal.status
                      }
                    </td>


                    <td>
                      {animal.localizacao ||
                        "—"}
                    </td>

                  </tr>

                );
              }
            )}


            {animais.length ===
              0 && (

              <tr>

                <td
                  colSpan={11}
                  className="reports-empty"
                >
                  Nenhum animal
                  encontrado para
                  os filtros
                  selecionados.
                </td>

              </tr>

            )}

          </tbody>

        </table>

      </div>

    </section>
  );
}


/* ============================================================
   RELATÓRIO DE EVENTOS
   ============================================================ */

function RelatorioEventos({
  eventos,
  animalMap,
  especie,
  status,
  dataInicio,
  dataFim,
}: {
  eventos: Evento[];

  animalMap: Map<
    number,
    Animal
  >;

  especie: string;

  status: string;

  dataInicio: string;

  dataFim: string;
}) {

  return (
    <section className="report-card printable-report">

      <div className="report-print-header">

        <span className="eyebrow">
          Histórico
        </span>


        <h2>
          Eventos registrados
        </h2>


        <div className="report-print-meta">

          <span>
            Espécie:{" "}
            <strong>
              {especie}
            </strong>
          </span>


          <span>
            Status:{" "}
            <strong>
              {status}
            </strong>
          </span>


          {dataInicio && (
            <span>
              De:{" "}
              <strong>
                {formatarData(
                  dataInicio
                )}
              </strong>
            </span>
          )}


          {dataFim && (
            <span>
              Até:{" "}
              <strong>
                {formatarData(
                  dataFim
                )}
              </strong>
            </span>
          )}


          <span>
            Total:{" "}
            <strong>
              {eventos.length}
            </strong>
          </span>

        </div>

      </div>


      <div className="table-container">

        <table className="report-table">

          <thead>

            <tr>

              <th>
                Data
              </th>


              <th>
                Animal
              </th>


              <th>
                Espécie
              </th>


              <th>
                Evento
              </th>


              <th>
                Descrição
              </th>

            </tr>

          </thead>


          <tbody>

            {eventos.map(
              (evento) => {

                const animal =
                  animalMap.get(
                    evento.animalId
                  );


                return (

                  <tr
                    key={
                      evento.id
                    }
                  >

                    <td>
                      {formatarData(
                        evento.dataEvento
                      )}
                    </td>


                    <td>
                      <strong>
                        {animal
                          ?.identificacao ??
                          "Animal"}
                      </strong>
                    </td>


                    <td>
                      {animal
                        ?.especie ??
                        evento.especie ??
                        "—"}
                    </td>


                    <td>
                      {
                        evento.tipoEvento
                      }
                    </td>


                    <td>
                      {evento.descricao ||
                        "—"}
                    </td>

                  </tr>

                );
              }
            )}


            {eventos.length ===
              0 && (

              <tr>

                <td
                  colSpan={5}
                  className="reports-empty"
                >
                  Nenhum evento
                  encontrado para
                  os filtros
                  selecionados.
                </td>

              </tr>

            )}

          </tbody>

        </table>

      </div>

    </section>
  );
}


/* ============================================================
   CARD DE RESUMO
   ============================================================ */

function SummaryCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;

  label: string;

  value:
    | number
    | string;
}) {

  return (

    <article className="report-summary-card">

      <div className="report-summary-icon">
        {icon}
      </div>


      <div>

        <span>
          {label}
        </span>


        <strong>
          {value}
        </strong>

      </div>

    </article>

  );
}