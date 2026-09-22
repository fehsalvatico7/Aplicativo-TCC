import type { Evento } from "../models/Evento";
import type { Animal } from "../models/Animal";

import { formatarData } from "../utils/date";
import { obterIconeEvento } from "../utils/eventoIcon";

interface ActivityTimelineProps {
  eventos: Evento[];
  animals: Animal[];
}

export default function ActivityTimeline({
  eventos,
  animals,
}: ActivityTimelineProps) {
  const animalsMap = new Map(
    animals.map((animal) => [animal.id, animal])
  );

  const eventosRecentes = eventos
    .slice()
    .sort((a, b) =>
      (b.dataEvento ?? "").localeCompare(a.dataEvento ?? "")
    )
    .slice(0, 8);

  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>Linha do tempo</h2>
      </div>

      <div className="timeline">
        {eventosRecentes.map((evento) => {
          const animal = animalsMap.get(evento.animalId);

          return (
            <div
              className="timeline-item"
              key={evento.id}
            >
              <span>
                {obterIconeEvento(evento.tipoEvento)}
              </span>

              <div>
                <strong>
                  {evento.tipoEvento}
                </strong>

                <p>
                  {animal?.identificacao || "Animal"} •{" "}
                  {formatarData(evento.dataEvento)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}