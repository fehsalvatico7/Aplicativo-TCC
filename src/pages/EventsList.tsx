import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";

import { db } from "../database/db";
import { eventService } from "../services/eventService";
import { formatarData } from "../utils/date";

export default function EventsList() {
  const eventos = useLiveQuery(
    () => db.eventos.orderBy("dataEvento").reverse().toArray(),
    [],
    []
  );

  const animals = useLiveQuery(() => db.animals.toArray(), [], []);

  const animalMap = new Map(
    animals.map((animal) => [animal.id, animal])
  );

  async function removerEvento(id: number) {
    const confirmou = window.confirm(
      "Excluir este evento? Lembretes vinculados também serão removidos."
    );

    if (!confirmou) {
      return;
    }

    await eventService.excluir(id);
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <span className="eyebrow">Histórico operacional</span>
          <h1>Eventos</h1>
          <p>{eventos.length} registros</p>
        </div>

        <Link to="/events" className="primary-button">
          <Plus size={18} />
          Novo evento
        </Link>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Animal</th>
              <th>Espécie</th>
              <th>Evento</th>
              <th>Descrição</th>
              <th />
            </tr>
          </thead>

          <tbody>
            {eventos.map((evento) => {
              const animal = animalMap.get(evento.animalId);

              return (
                <tr key={evento.id}>
                  <td>{formatarData(evento.dataEvento)}</td>

                  <td>
                    <strong>
                      {animal?.identificacao || "—"}
                    </strong>
                  </td>

                  <td>
                    {evento.especie || animal?.especie || "Não informada"}
                  </td>

                  <td>
                    <span className="badge">
                      {evento.tipoEvento}
                    </span>
                  </td>

                  <td>{evento.descricao || "—"}</td>

                  <td>
                    <button
                      type="button"
                      className="icon-button danger"
                      aria-label="Excluir evento"
                      onClick={() => {
                        if (evento.id) {
                          removerEvento(evento.id);
                        }
                      }}
                    >
                      <Trash2 size={17} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}