import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { Animal } from "../models/Animal";
import type { Evento } from "../models/Evento";

interface DashboardChartProps {
  animals: Animal[];
  eventos: Evento[];
  especieSelecionada: string;
}

interface ChartData {
  name: string;
  value: number;
}

interface MonthlyEventData {
  mes: string;
  quantidade: number;
}

const COLORS = [
  "#2f855a",
  "#3182ce",
  "#d69e2e",
  "#805ad5",
  "#dd6b20",
  "#e53e3e",
];

// Espécies não mamíferas que não possuem gestação
const ESPECIES_NAO_MAMIFERAS = ["Aves", "Galinha", "Peixes", "Abelhas"];

// Espécies com controle de lactação habilitado
const ESPECIES_COM_LACTACAO = ["Bovino", "Caprino"];

function normalizarTexto(value?: string): string {
  return (
    value
      ?.trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") ?? ""
  );
}

function groupValues(
  values: Array<string | null | undefined>
): ChartData[] {
  const grouped = values.reduce<Record<string, number>>(
    (accumulator, value) => {
      const normalizedValue =
        value?.trim() || "Não informado";

      accumulator[normalizedValue] =
        (accumulator[normalizedValue] || 0) + 1;

      return accumulator;
    },
    {}
  );

  return Object.entries(grouped).map(
    ([name, value]) => ({
      name,
      value,
    })
  );
}

function getMonthlyEvents(
  eventos: Evento[]
): MonthlyEventData[] {
  return Array.from(
    { length: 12 },
    (_, index) => {
      const date = new Date();

      date.setDate(1);
      date.setHours(0, 0, 0, 0);

      date.setMonth(
        date.getMonth() - 11 + index
      );

      const year = date.getFullYear();

      const month = String(
        date.getMonth() + 1
      ).padStart(2, "0");

      const monthKey =
        `${year}-${month}`;

      const quantidade =
        eventos.filter((evento) =>
          evento.dataEvento?.startsWith(
            monthKey
          )
        ).length;

      const mes = date
        .toLocaleDateString(
          "pt-BR",
          {
            month: "short",
          }
        )
        .replace(".", "");

      return {
        mes,
        quantidade,
      };
    }
  );
}

export default function DashboardChart({
  animals,
  eventos,
  especieSelecionada,
}: DashboardChartProps) {
  /*
   * ================================
   * ESPÉCIES
   * ================================
   */

  const speciesData = groupValues(
    animals.map(
      (animal) => animal.especie
    )
  );

  /*
   * ================================
   * STATUS
   * ================================
   */

  const statusData = groupValues(
    animals.map(
      (animal) => animal.status
    )
  );

  /*
   * ================================
   * FILTRO DE ANIMAIS POR ESPÉCIE
   * ================================
   */

  const animaisFiltrados =
    especieSelecionada === "Todas"
      ? animals
      : animals.filter(
          (animal) => animal.especie === especieSelecionada
        );

  /*
   * ================================
   * SITUAÇÃO GESTACIONAL (Mamíferos)
   * ================================
   */

  const gestacaoData = groupValues(
    animaisFiltrados
      .filter(
        (animal) =>
          normalizarTexto(animal.sexo) === "femea" ||
          animal.situacaoGestacional
      )
      .map(
        (animal) =>
          animal.situacaoGestacional ??
          "Não gestante"
      )
  );

  /*
   * ================================
   * LACTAÇÃO (Apenas Bovinos e Caprinos fêmeas)
   * ================================
   */

  const lactacaoData = groupValues(
    animaisFiltrados
      .filter((animal) => {
        const ehEspecieLactante = ESPECIES_COM_LACTACAO.includes(animal.especie);
        const ehFemea = normalizarTexto(animal.sexo) === "femea";

        return (ehEspecieLactante && ehFemea) || animal.situacaoLactacao;
      })
      .map(
        (animal) =>
          animal.situacaoLactacao ??
          "Seca"
      )
  );

  /*
   * ================================
   * EVENTOS POR MÊS
   * ================================
   */

  const monthlyEvents =
    getMonthlyEvents(eventos);

  /*
   * ================================
   * CONTROLE DE EXIBIÇÃO
   * ================================
   */

  const exibirAnaliseGestacional =
    !ESPECIES_NAO_MAMIFERAS.includes(especieSelecionada);

  const exibirAnaliseLactacao =
    especieSelecionada === "Todas" ||
    ESPECIES_COM_LACTACAO.includes(especieSelecionada);

  return (
    <section className="dashboard-charts">
      <div className="dashboard-section-header">
        <div>
          <span className="eyebrow">
            Indicadores gerenciais
          </span>

          <h2>
            Análises{" "}
            {especieSelecionada !==
            "Todas"
              ? `de ${especieSelecionada}`
              : "do rebanho"}
          </h2>
        </div>
      </div>

      <div className="dashboard-chart-grid">
        {/* =========================
            DISTRIBUIÇÃO POR ESPÉCIE
        ========================== */}

        <article className="chart-card">
          <h3>
            Distribuição por espécie
          </h3>

          {speciesData.length > 0 ? (
            <div className="chart-container">
              <ResponsiveContainer
                width="100%"
                height={300}
              >
                <PieChart>
                  <Pie
                    data={speciesData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    stroke="#ffffff"
                    strokeWidth={2}
                  >
                    {speciesData.map((item, index) => (
                      <Cell
                        key={`${item.name}-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip />

                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChartMessage
              message="Nenhum animal cadastrado."
            />
          )}
        </article>

        {/* =========================
            STATUS DOS ANIMAIS
        ========================== */}

        <article className="chart-card">
          <h3>
            Status dos animais
          </h3>

          {statusData.length > 0 ? (
            <div className="chart-container">
              <ResponsiveContainer
                width="100%"
                height={300}
              >
                <BarChart
                  data={statusData}
                  margin={{
                    top: 10,
                    right: 20,
                    left: 0,
                    bottom: 10,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                  />

                  <Tooltip />

                  <Bar
                    dataKey="value"
                    name="Quantidade"
                    fill="#3182ce"
                    radius={[
                      8,
                      8,
                      0,
                      0,
                    ]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChartMessage
              message="Nenhum status disponível."
            />
          )}
        </article>

        {/* =========================
            EVENTOS POR MÊS
        ========================== */}

        <article className="chart-card">
          <h3>
            Eventos nos últimos meses
          </h3>

          <div className="chart-container">
            <ResponsiveContainer
              width="100%"
              height={300}
            >
              <LineChart
                data={monthlyEvents}
                margin={{
                  top: 10,
                  right: 20,
                  left: 0,
                  bottom: 10,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="mes"
                  tickLine={false}
                  axisLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                />

                <Tooltip />

                <Line
                  type="monotone"
                  dataKey="quantidade"
                  name="Eventos"
                  stroke="#3182ce"
                  strokeWidth={3}
                  dot={{
                    r: 4,
                    fill: "#ffffff",
                    strokeWidth: 3,
                  }}
                  activeDot={{
                    r: 6,
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* =========================
            SITUAÇÃO GESTACIONAL
        ========================== */}

        {exibirAnaliseGestacional && (
          <article className="chart-card">
            <h3>
              Situação gestacional
            </h3>

            {gestacaoData.length > 0 ? (
              <div className="chart-container">
                <ResponsiveContainer
                  width="100%"
                  height={300}
                >
                  <BarChart
                    data={gestacaoData}
                    layout="vertical"
                    margin={{
                      top: 10,
                      right: 25,
                      left: 40,
                      bottom: 10,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                    />

                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                    />

                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tickLine={false}
                      axisLine={false}
                    />

                    <Tooltip />

                    <Bar
                      dataKey="value"
                      name="Quantidade"
                      fill="#805ad5"
                      radius={[
                        0,
                        8,
                        8,
                        0,
                      ]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChartMessage
                message="Nenhum animal disponível para análise gestacional."
              />
            )}
          </article>
        )}

        {/* =========================
            LACTAÇÃO
        ========================== */}

        {exibirAnaliseLactacao && (
          <article className="chart-card">
            <h3>
              Situação de lactação
            </h3>

            {lactacaoData.length > 0 ? (
              <div className="chart-container">
                <ResponsiveContainer
                  width="100%"
                  height={300}
                >
                  <BarChart
                    data={lactacaoData}
                    layout="vertical"
                    margin={{
                      top: 10,
                      right: 25,
                      left: 40,
                      bottom: 10,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                    />

                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                    />

                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tickLine={false}
                      axisLine={false}
                    />

                    <Tooltip />

                    <Bar
                      dataKey="value"
                      name="Quantidade"
                      fill="#d69e2e"
                      radius={[
                        0,
                        8,
                        8,
                        0,
                      ]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChartMessage
                message="Nenhuma fêmea disponível para análise de lactação."
              />
            )}
          </article>
        )}
      </div>
    </section>
  );
}

function EmptyChartMessage({
  message,
}: {
  message: string;
}) {
  return (
    <div
      style={{
        minHeight: 300,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#718096",
        textAlign: "center",
        padding: 24,
      }}
    >
      <p>{message}</p>
    </div>
  );
}