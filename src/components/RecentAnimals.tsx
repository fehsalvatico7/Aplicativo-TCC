import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  PawPrint,
} from "lucide-react";

import type { Animal } from "../models/Animal";

import AnimalAvatar from "./AnimalAvatar";

import "../styles/recentAnimals.css";

interface RecentAnimalsProps {
  animals: Animal[];
}

export default function RecentAnimals({
  animals,
}: RecentAnimalsProps) {
  const navigate = useNavigate();

  const recentes = useMemo(() => {
    return [...(animals ?? [])]
      .sort((a, b) => {
        const dataA =
          a.dataCadastro ??
          a.dataAtualizacao ??
          "";

        const dataB =
          b.dataCadastro ??
          b.dataAtualizacao ??
          "";

        return dataB.localeCompare(dataA);
      })
      .slice(0, 5);
  }, [animals]);

  function abrirAnimal(animal: Animal) {
    if (!animal.id) {
      return;
    }

    navigate(`/animals/${animal.id}`);
  }

  return (
    <section className="recent-animals-card">
      <div className="recent-animals-header">
        <div>
          <span className="eyebrow">
            Cadastro recente
          </span>

          <h2>
            Animais recentes
          </h2>
        </div>

        <button
          type="button"
          className="recent-animals-link"
          onClick={() =>
            navigate("/animals")
          }
        >
          Ver todos

          <ArrowRight size={16} />
        </button>
      </div>

      {recentes.length === 0 ? (
        <div className="recent-animals-empty">
          <PawPrint size={28} />

          <p>
            Nenhum animal cadastrado.
          </p>
        </div>
      ) : (
        <div className="recent-animals-list">
          {recentes.map((animal) => (
            <button
              key={animal.id}
              type="button"
              className="recent-animal-item"
              onClick={() =>
                abrirAnimal(animal)
              }
            >
              <AnimalAvatar
                animal={animal}
                size={44}
              />

              <div className="recent-animal-info">
                <strong>
                  {animal.identificacao ||
                    "Sem identificação"}
                </strong>

                <span>
                  {animal.especie ||
                    "Espécie não informada"}

                  {animal.raca
                    ? ` • ${animal.raca}`
                    : ""}
                </span>
              </div>

              <div className="recent-animal-meta">
                <span className="recent-animal-sex">
                  {animal.sexo || "—"}
                </span>

                <span
                  className={`status-pill status-${normalizarClasse(
                    animal.status
                  )}`}
                >
                  {animal.status || "—"}
                </span>
              </div>

              <ArrowRight
                size={17}
                className="recent-animal-arrow"
              />
            </button>
          ))}
        </div>
      )}
    </section>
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