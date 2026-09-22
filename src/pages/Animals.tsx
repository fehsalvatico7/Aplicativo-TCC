import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Eye, Plus, Search } from "lucide-react";

import { db } from "../database/db";
import { possuiControleReprodutivo } from "../utils/reproduction";
import AnimalAvatar from "../components/AnimalAvatar";

import "../styles/animals.css";

export default function Animals() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Todos");

  const animals = useLiveQuery(
    () => db.animals.orderBy("identificacao").toArray(),
    [],
    []
  );

  const filtered = useMemo(() => {
    const searchNormalized = search
      .trim()
      .toLocaleLowerCase("pt-BR");

    return animals.filter((animal) => {
      const matchesStatus =
        status === "Todos" ||
        animal.status === status;

      const searchableText = [
        animal.identificacao,
        animal.especie,
        animal.raca ?? "",
        animal.sexo ?? "",
      ]
        .join(" ")
        .toLocaleLowerCase("pt-BR");

      const matchesSearch =
        !searchNormalized ||
        searchableText.includes(searchNormalized);

      return matchesStatus && matchesSearch;
    });
  }, [animals, search, status]);

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <span className="eyebrow">
            Cadastro zootécnico
          </span>

          <h1>Animais</h1>

          <p>
            {filtered.length} registros encontrados
          </p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={() =>
            navigate("/animals/register")
          }
        >
          <Plus size={18} />

          Novo animal
        </button>
      </div>

      <section className="animals-toolbar">
        <div className="animals-search">
          <Search size={19} />

          <input
            type="text"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Buscar identificação, espécie ou raça"
          />
        </div>

        <div className="animals-filter">
          <span>Status</span>

          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value)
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
      </section>

      <section className="table-container">
        <table>
          <thead>
            <tr>
              <th>Identificação</th>
              <th>Espécie / raça</th>
              <th>Sexo</th>
              <th>Peso</th>
              <th>Situação reprodutiva</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>

          <tbody>
            {filtered.map((animal) => {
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

              return (
                <tr key={animal.id}>
                  <td>
                    <div className="animal-identification-cell">
                      <AnimalAvatar
                        animal={animal}
                        size={46}
                      />

                      <div className="animal-identification-text">
                        <strong>
                          {animal.identificacao}
                        </strong>

                        <span className="table-secondary">
                          {animal.especie}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div>
                      <strong>
                        {animal.especie}
                      </strong>

                      <div className="table-secondary">
                        {animal.raca ||
                          "Sem raça informada"}
                      </div>
                    </div>
                  </td>

                  <td>
                    {animal.sexo || "—"}
                  </td>

                  <td>
                    {animal.peso != null
                      ? `${animal.peso} kg`
                      : "—"}
                  </td>

                  <td>
                    {possuiReproducao ? (
                      <div className="reproduction-status">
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
                            : "🌾 Seca"}
                        </span>
                      </div>
                    ) : (
                      <span className="table-secondary">
                        Não aplicável
                      </span>
                    )}
                  </td>

                  <td>
                    <span
                      className={`badge status-${normalizarClasse(
                        animal.status
                      )}`}
                    >
                      {animal.status}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => {
                        if (
                          animal.id !==
                          undefined
                        ) {
                          navigate(
                            `/animals/${animal.id}`
                          );
                        }
                      }}
                      title="Ver detalhes"
                      aria-label={`Ver detalhes de ${animal.identificacao}`}
                    >
                      <Eye size={17} />
                    </button>
                  </td>
                </tr>
              );
            })}

            {filtered.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <div className="animals-empty-table">
                    Nenhum animal encontrado.
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}

function normalizarClasse(
  value?: string
): string {
  return (
    value
      ?.trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        ""
      )
      .replace(/\s+/g, "-") ??
    ""
  );
}