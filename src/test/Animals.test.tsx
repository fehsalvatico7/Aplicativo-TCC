
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "react-router-dom";

import Animals from "../pages/Animals";
import { possuiControleReprodutivo } from "../utils/reproduction";

vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(),
}));

vi.mock("../database/db", () => ({
  db: {
    animals: {
      orderBy: vi.fn(() => ({
        toArray: vi.fn(),
      })),
    },
  },
}));

vi.mock("../utils/reproduction", () => ({
  possuiControleReprodutivo: vi.fn(),
}));

vi.mock("../components/AnimalAvatar", () => ({
  default: () => <div data-testid="animal-avatar" />,
}));

const animaisTeste = [
  {
    id: 1,
    identificacao: "Mimosa",
    especie: "Bovino",
    raca: "Holandesa",
    sexo: "Fêmea",
    peso: 450,
    status: "Ativo",
    situacaoGestacional: "Gestante",
    situacaoLactacao: "Lactante",
  },
  {
    id: 2,
    identificacao: "Trovão",
    especie: "Equino",
    raca: "Crioulo",
    sexo: "Macho",
    peso: 380,
    status: "Vendido",
  },
  {
    id: 3,
    identificacao: "Animal sem raça",
    especie: "Suíno",
    raca: "",
    sexo: "",
    status: "Ativo",
  },
];

const navegar = vi.fn();

describe("Página Animals", () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    vi.mocked(useNavigate).mockReturnValue(navegar as never);

    vi.mocked(useLiveQuery).mockReturnValue(
      animaisTeste as never
    );

    vi.mocked(possuiControleReprodutivo).mockImplementation(
      (animal) => animal.especie === "Bovino"
    );
  });

  it("deve renderizar o título e a quantidade de animais", () => {
    render(<Animals />);

    expect(
      screen.getByRole("heading", { name: "Animais" })
    ).toBeInTheDocument();

    expect(
      screen.getByText("3 registros encontrados")
    ).toBeInTheDocument();
  });

  it("deve listar os animais cadastrados", () => {
    render(<Animals />);

    expect(screen.getByText("Mimosa")).toBeInTheDocument();
    expect(screen.getByText("Trovão")).toBeInTheDocument();
    expect(
      screen.getByText("Animal sem raça")
    ).toBeInTheDocument();
  });

  it("deve exibir espécie, raça, sexo e peso", () => {
    render(<Animals />);

    expect(screen.getAllByText("Bovino").length).toBeGreaterThan(0);
    expect(screen.getByText("Holandesa")).toBeInTheDocument();
    expect(screen.getByText("Fêmea")).toBeInTheDocument();
    expect(screen.getByText("450 kg")).toBeInTheDocument();
    expect(screen.getByText("380 kg")).toBeInTheDocument();
  });

  it("deve mostrar os valores padrão quando raça ou sexo não forem informados", () => {
    render(<Animals />);

    expect(screen.getByText("Sem raça informada")).toBeInTheDocument();
    expect(screen.getByText("Não aplicável")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("deve exibir a situação reprodutiva quando aplicável", () => {
    render(<Animals />);

    expect(screen.getByText("Gestante")).toBeInTheDocument();
    expect(screen.getByText("🥛 Lactante")).toBeInTheDocument();
  });

  it("deve filtrar os animais pelo texto digitado", () => {
    render(<Animals />);

    fireEvent.change(
      screen.getByPlaceholderText(
        "Buscar identificação, espécie ou raça"
      ),
      { target: { value: "holandesa" } }
    );

    expect(screen.getByText("Mimosa")).toBeInTheDocument();
    expect(screen.queryByText("Trovão")).not.toBeInTheDocument();
    expect(
      screen.getByText("1 registros encontrados")
    ).toBeInTheDocument();
  });

  it("deve ignorar diferenças entre maiúsculas e minúsculas na busca", () => {
    render(<Animals />);

    fireEvent.change(
      screen.getByPlaceholderText(
        "Buscar identificação, espécie ou raça"
      ),
      { target: { value: "MIMOSA" } }
    );

    expect(screen.getByText("Mimosa")).toBeInTheDocument();
    expect(screen.queryByText("Trovão")).not.toBeInTheDocument();
  });

  it("deve filtrar os animais pelo status", () => {
    render(<Animals />);

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "Vendido" },
    });

    expect(screen.getByText("Trovão")).toBeInTheDocument();
    expect(screen.queryByText("Mimosa")).not.toBeInTheDocument();
    expect(
      screen.getByText("1 registros encontrados")
    ).toBeInTheDocument();
  });

  it("deve combinar o filtro de status com a busca", () => {
    render(<Animals />);

    fireEvent.change(
      screen.getByPlaceholderText(
        "Buscar identificação, espécie ou raça"
      ),
      { target: { value: "animal" } }
    );

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "Ativo" },
    });

    expect(
      screen.getByText("Animal sem raça")
    ).toBeInTheDocument();

    expect(screen.queryByText("Trovão")).not.toBeInTheDocument();

    expect(
      screen.getByText("1 registros encontrados")
    ).toBeInTheDocument();
  });

  it("deve mostrar mensagem quando nenhum animal corresponder à busca", () => {
    render(<Animals />);

    fireEvent.change(
      screen.getByPlaceholderText(
        "Buscar identificação, espécie ou raça"
      ),
      { target: { value: "animal inexistente" } }
    );

    expect(
      screen.getByText("Nenhum animal encontrado.")
    ).toBeInTheDocument();
  });

  it("deve navegar para o cadastro ao clicar em Novo animal", () => {
    render(<Animals />);

    fireEvent.click(
      screen.getByRole("button", { name: /Novo animal/i })
    );

    expect(navegar).toHaveBeenCalledWith("/animals/register");
  });

  it("deve navegar para os detalhes do animal selecionado", () => {
    render(<Animals />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Ver detalhes de Mimosa",
      })
    );

    expect(navegar).toHaveBeenCalledWith("/animals/1");
  });

  it("não deve navegar para detalhes se o animal não tiver ID", () => {
    vi.mocked(useLiveQuery).mockReturnValue(
      [
        {
          ...animaisTeste[0],
          id: undefined,
        },
      ] as never
    );

    render(<Animals />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Ver detalhes de Mimosa",
      })
    );

    expect(navegar).not.toHaveBeenCalled();
  });

  it("deve mostrar uma mensagem quando não houver animais cadastrados", () => {
    vi.mocked(useLiveQuery).mockReturnValue([] as never);

    render(<Animals />);

    expect(
      screen.getByText("0 registros encontrados")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Nenhum animal encontrado.")
    ).toBeInTheDocument();
  });
});