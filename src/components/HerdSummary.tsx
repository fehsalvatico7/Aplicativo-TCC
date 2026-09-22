import type { Animal } from "../models/Animal";

interface HerdSummaryProps {
  animals: Animal[];
}

export default function HerdSummary({
  animals,
}: HerdSummaryProps) {
  const ativos = animals.filter(
    (animal) => animal.status === "Ativo"
  ).length;

  const femeas = animals.filter(
    (animal) => animal.sexo === "Fêmea"
  ).length;

  const machos = animals.filter(
    (animal) => animal.sexo === "Macho"
  ).length;

  const prenhes = animals.filter(
    (animal) =>
      animal.situacaoGestacional === "Prenha"
  ).length;

  return (
    <section className="panel">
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
    </section>
  );
}