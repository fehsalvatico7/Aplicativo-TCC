
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { Plus, Trash2, Eye, X } from "lucide-react";

import { db } from "../database/db";
import { eventService } from "../services/eventService";
import { formatarData } from "../utils/date";
import type { Evento } from "../models/Evento";

const NOMES_DETALHES: Record<string, string> = {
  peso: "Peso",
  doenca: "Doença",
  tratamento: "Tratamento",
  medicamento: "Medicamento",
  dose: "Dose",
  responsavel: "Responsável",
  destino: "Destino",
  valor: "Valor da venda",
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

export default function EventsList() {
  const [eventoSelecionado, setEventoSelecionado] =
    useState<Evento | null>(null);

  const eventos = useLiveQuery(
    () => db.eventos.orderBy("dataEvento").reverse().toArray(),
    [],
    []
  );

  const animals = useLiveQuery(
    () => db.animals.toArray(),
    [],
    []
  );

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

    if (eventoSelecionado?.id === id) {
      setEventoSelecionado(null);
    }
  }

  function formatarDetalhe(valor: string | number) {
    if (typeof valor === "number") {
      return String(valor);
    }

    return valor;
  }

  const detalhes = Object.entries(
    eventoSelecionado?.detalhes ?? {}
  ).filter(
    ([, valor]) =>
      valor !== undefined &&
      valor !== null &&
      valor !== ""
  );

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
              <th>Detalhes</th>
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
                    {evento.especie ||
                      animal?.especie ||
                      "Não informada"}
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
                      className="icon-button"
                      aria-label="Visualizar detalhes do evento"
                      title="Visualizar detalhes"
                      onClick={() => setEventoSelecionado(evento)}
                    >
                      <Eye size={17} />
                    </button>
                  </td>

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

      {eventoSelecionado && (
        <div
          role="presentation"
          onClick={() => setEventoSelecionado(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.55)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "16px",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-detalhes"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "var(--card-bg, #fff)",
              color: "var(--text-color, #222)",
              borderRadius: "12px",
              padding: "24px",
              width: "100%",
              maxWidth: "520px",
              maxHeight: "85vh",
              overflowY: "auto",
              boxShadow: "0 10px 35px rgba(0,0,0,0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <div>
                <span className="eyebrow">
                  Histórico operacional
                </span>

                <h2 id="titulo-detalhes">
                  Detalhes do evento
                </h2>
              </div>

              <button
                type="button"
                className="icon-button"
                aria-label="Fechar detalhes"
                onClick={() => setEventoSelecionado(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ marginBottom: "18px" }}>
              <p>
                <strong>Evento:</strong>{" "}
                {eventoSelecionado.tipoEvento}
              </p>

              <p>
                <strong>Data:</strong>{" "}
                {formatarData(eventoSelecionado.dataEvento)}
              </p>

              <p>
                <strong>Descrição:</strong>{" "}
                {eventoSelecionado.descricao || "Não informada"}
              </p>
            </div>

            <hr />

            <h3 style={{ marginTop: "18px" }}>
              Informações adicionais
            </h3>

            {detalhes.length > 0 ? (
              <div
                style={{
                  display: "grid",
                  gap: "12px",
                  marginTop: "16px",
                }}
              >
                {detalhes.map(([chave, valor]) => (
                  <div key={chave}>
                    <strong>
                      {NOMES_DETALHES[chave] || chave}:
                    </strong>

                    <p style={{ margin: "4px 0 0" }}>
                      {formatarDetalhe(valor as string | number)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p>
                Este evento não possui informações adicionais
                cadastradas.
              </p>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: "24px",
              }}
            >
              <button
                type="button"
                className="primary-button"
                onClick={() => setEventoSelecionado(null)}
              >
                Fechar
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
