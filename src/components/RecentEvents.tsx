import type { Evento } from "../models/Evento";
import type { Animal } from "../models/Animal";

import { formatarData } from "../utils/date";

interface RecentEventsProps {
  eventos: Evento[];
  animals: Animal[];
}

export default function RecentEvents({
  eventos,
  animals,
}: RecentEventsProps) {
  const animalsMap = new Map(
    animals.map((animal) => [animal.id, animal])
  );

  const eventosRecentes = eventos
    .slice()
    .sort((a, b) =>
      (b.dataEvento ?? "").localeCompare(a.dataEvento ?? "")
    )
    .slice(0, 5);

  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>Eventos recentes</h2>
      </div>

      <div className="compact-list">
        {eventosRecentes.map((evento) => {
          const animal = animalsMap.get(evento.animalId);

          return (
            <div
              className="compact-row"
              key={evento.id}
            >
              <div>
                <strong>
                  {evento.tipoEvento}
                </strong>

                <span>
                  {animal?.identificacao || "Animal"}
                </span>
              </div>

              <em>
                {formatarData(evento.dataEvento)}
              </em>
            </div>
          );
        })}
      </div>
    </section>
  );
}