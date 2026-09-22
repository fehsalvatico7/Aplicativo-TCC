import type { Lembrete } from "../models/Lembrete";

import { formatarData } from "../utils/date";

interface SmartAlertsProps {
  lembretes: Lembrete[];
}

export default function SmartAlerts({
  lembretes,
}: SmartAlertsProps) {
  const pendentes = lembretes
    .filter(
      (lembrete) =>
        lembrete.status === "Pendente"
    )
    .sort((a, b) =>
      (a.dataPrevista ?? "").localeCompare(
        b.dataPrevista ?? ""
      )
    );

  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>Alertas inteligentes</h2>

        <span>
          {pendentes.length} pendentes
        </span>
      </div>

      <div className="alert-list">
        {pendentes.slice(0, 5).map((lembrete) => (
          <div
            className={`alert-item priority-${lembrete.prioridade.toLowerCase()}`}
            key={lembrete.id}
          >
            <div>
              <strong>
                {lembrete.titulo}
              </strong>

              <p>
                {lembrete.tipo}
              </p>
            </div>

            <time>
              {formatarData(lembrete.dataPrevista)}
            </time>
          </div>
        ))}
      </div>
    </section>
  );
}