
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AnimalDetails from "../pages/AnimalDetails";

afterEach(() => {
  cleanup();
});
// Simula o hook que consulta o banco.
vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: vi.fn(),
}));

// Evita acesso ao banco real durante os testes.
vi.mock("../database/db", () => ({
  db: {
    animals: {},
    eventos: {},
  },
}));

// Evita depender do componente visual do avatar.
vi.mock("../components/AnimalAvatar", () => ({
  default: () => <div data-testid="animal-avatar" />,
}));

// Isola as funções auxiliares.
vi.mock("../utils/date", () => ({
  formatarData: (data: string) => data,
}));

vi.mock("../utils/reproduction", () => ({
  possuiControleReprodutivo: () => false,
}));

import { useLiveQuery } from "dexie-react-hooks";

const animalTeste = {
  id: 1,
  identificacao: "Mimosa",
  especie: "Bovino",
  raca: "Holandesa",
  status: "Ativo",
  sexo: "Fêmea",
  dataNascimento: "2023-01-15",
  peso: 450,
  origem: "Nascimento",
  localizacao: "Pasto 1",
  observacoes: "Animal de teste",
  situacaoGestacional: "Não gestante",
  situacaoLactacao: "Seca",
  foto: undefined,
  maeId: undefined,
  paiId: undefined,
};

const eventosTeste = [
  {
    id: 10,
    animalId: 1,
    tipoEvento: "Pesagem",
    dataEvento: "2026-10-20",
    descricao: "Pesagem de rotina",
    detalhes: { peso: 450 },
  },
];

let resultados: unknown[];
let indiceConsulta: number;

function renderizarPagina(id = "1") {
  return render(
    <MemoryRouter initialEntries={[`/animals/${id}`]}>
      <Routes>
        <Route
          path="/animals/:id"
          element={<AnimalDetails />}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("AnimalDetails", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    resultados = [animalTeste, eventosTeste, [animalTeste]];
    indiceConsulta = 0;

    vi.mocked(useLiveQuery).mockImplementation(() => {
      const resultado =
        resultados[indiceConsulta % 3];

      indiceConsulta++;

      return resultado as never;
    });
  });

  it("deve exibir os dados do animal", () => {
    renderizarPagina();

    expect(
      screen.getByRole("heading", { name: "Mimosa" })
    ).toBeInTheDocument();

    expect(screen.getByText("Bovino")).toBeInTheDocument();
    expect(screen.getByText("Holandesa")).toBeInTheDocument();
    expect(screen.getByText("450 kg")).toBeInTheDocument();
    expect(screen.getByText("Pasto 1")).toBeInTheDocument();
  });

  it("deve informar quando o animal não existe", () => {
    resultados = [null, [], []];

    renderizarPagina("999");

    expect(
      screen.getByRole("heading", {
        name: "Animal não encontrado",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Voltar" })
    ).toBeInTheDocument();
  });

  it("deve exibir os eventos do animal", () => {
    renderizarPagina();

    expect(
      screen.getByRole("heading", {
        name: /Timeline de eventos/i,
      })
    ).toBeInTheDocument();

    expect(screen.getByText("Pesagem")).toBeInTheDocument();
    expect(
      screen.getByText(/Pesagem de rotina/)
    ).toBeInTheDocument();

    expect(
      screen.getByText(/1 pesagem no histórico/)
    ).toBeInTheDocument();
  });

  it("deve informar quando não há eventos", () => {
    resultados = [animalTeste, [], [animalTeste]];

    renderizarPagina();

    expect(
      screen.getByText(
        "Nenhum evento registrado para este animal."
      )
    ).toBeInTheDocument();

    expect(
      screen.getByText(/0 pesagens no histórico/)
    ).toBeInTheDocument();
  });

  it("deve exibir as observações do animal", () => {
    renderizarPagina();

    expect(
      screen.getByText("Animal de teste")
    ).toBeInTheDocument();
  });
});
