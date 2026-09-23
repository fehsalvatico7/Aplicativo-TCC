import type { Animal } from "../models/Animal";

interface HerdSummaryProps {
  animals: Animal[];
  especieSelecionada: string;
}

interface FaixaEtaria {
  label: string;
  femeas: number;
  machos: number;
  total: number;
}

function calcularIdadeEmMeses(
  dataNascimento?: string
): number | null {
  if (!dataNascimento) {
    return null;
  }

  const nascimento = new Date(dataNascimento);

  if (Number.isNaN(nascimento.getTime())) {
    return null;
  }

  const hoje = new Date();

  let meses =
    (hoje.getFullYear() - nascimento.getFullYear()) * 12 +
    (hoje.getMonth() - nascimento.getMonth());

  if (hoje.getDate() < nascimento.getDate()) {
    meses--;
  }

  return Math.max(0, meses);
}

function obterFaixaEtaria(
  meses: number
): number {
  if (meses <= 12) {
    return 0;
  }

  if (meses <= 24) {
    return 1;
  }

  if (meses <= 36) {
    return 2;
  }

  return 3;
}

export default function HerdSummary({
  animals,
  especieSelecionada,
}: HerdSummaryProps) {
  const animaisFiltrados =
    especieSelecionada === "Todas"
      ? animals
      : animals.filter(
          (animal) =>
            animal.especie?.toLowerCase() ===
            especieSelecionada.toLowerCase()
        );

  const ativos = animaisFiltrados.filter(
    (animal) => animal.status === "Ativo"
  ).length;

  const femeas = animaisFiltrados.filter(
    (animal) => animal.sexo === "Fêmea"
  ).length;

  const machos = animaisFiltrados.filter(
    (animal) => animal.sexo === "Macho"
  ).length;

  const prenhes = animaisFiltrados.filter(
    (animal) =>
      animal.situacaoGestacional === "Prenha"
  ).length;

  const faixasEtarias: FaixaEtaria[] = [
    {
      label: "0–12 meses",
      femeas: 0,
      machos: 0,
      total: 0,
    },
    {
      label: "13–24 meses",
      femeas: 0,
      machos: 0,
      total: 0,
    },
    {
      label: "25–36 meses",
      femeas: 0,
      machos: 0,
      total: 0,
    },
    {
      label: "Mais de 36 meses",
      femeas: 0,
      machos: 0,
      total: 0,
    },
  ];

  animaisFiltrados.forEach((animal) => {
    const idadeEmMeses = calcularIdadeEmMeses(
      animal.dataNascimento
    );

    if (idadeEmMeses === null) {
      return;
    }

    const indiceFaixa =
      obterFaixaEtaria(idadeEmMeses);

    const faixa =
      faixasEtarias[indiceFaixa];

    faixa.total++;

    if (animal.sexo === "Fêmea") {
      faixa.femeas++;
    }

    if (animal.sexo === "Macho") {
      faixa.machos++;
    }
  });

  return (
    <section className="panel herd-summary">
      <div className="panel-heading">
        <h2>Resumo do rebanho</h2>
      </div>

      <div className="summary-grid">
        <div>
          <strong>{ativos}</strong>
          <span>Ativos</span>
        </div>

        <div>
          <strong>{femeas}</strong>
          <span>Fêmeas</span>
        </div>

        <div>
          <strong>{machos}</strong>
          <span>Machos</span>
        </div>

        <div>
          <strong>{prenhes}</strong>
          <span>Prenhes</span>
        </div>
      </div>

      <div className="age-summary">
        <div className="age-summary-heading">
          <h3>Distribuição por idade</h3>
        </div>

        <div className="age-summary-grid">
          {faixasEtarias.map((faixa) => (
            <div
              className="age-summary-card"
              key={faixa.label}
            >
              <span className="age-summary-label">
                {faixa.label}
              </span>

              <strong className="age-summary-total">
                {faixa.total}
              </strong>

              <div className="age-summary-sex">
                <span className="age-sex females">
                  <span className="age-sex-dot" />
                  Fêmeas {faixa.femeas}
                </span>

                <span className="age-sex males">
                  <span className="age-sex-dot" />
                  Machos {faixa.machos}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}