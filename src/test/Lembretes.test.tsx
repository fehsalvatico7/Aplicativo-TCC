import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import Lembretes from "../pages/Lembretes";
import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "react-router-dom";
import { db } from "../database/db";
import { eventService } from "../services/eventService";

vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(),
}));

vi.mock("../database/db", () => ({
  db: {
    lembretes: {
      orderBy: vi.fn(() => ({
        toArray: vi.fn(),
      })),
      update: vi.fn(),
    },
    animals: {
      toArray: vi.fn(),
      get: vi.fn(),
      update: vi.fn(),
    },
    eventos: {
      where: vi.fn(() => ({
        equals: vi.fn(() => ({
          filter: vi.fn(() => ({
            first: vi.fn(),
          })),
        })),
      })),
    },
  },
}));

vi.mock("../services/eventService", () => ({
  eventService: {
    registrar: vi.fn(),
  },
}));

const lembretesTeste = [
  {
    id: 1,
    titulo: "Vacinação da Mimosa",
    tipo: "Vacinação",
    descricao: "Aplicar vacina anual",
    animalId: 10,
    dataPrevista: "2099-12-20",
    origem: "Manual",
    status: "Pendente",
  },
  {
    id: 2,
    titulo: "Parto previsto da Mimosa",
    tipo: "Parto previsto",
    descricao: "Acompanhar o parto",
    animalId: 10,
    dataPrevista: "2099-12-25",
    origem: "Automático",
    status: "Pendente",
  },
  {
    id: 3,
    titulo: "Vacinação antiga",
    tipo: "Vacinação",
    descricao: "",
    animalId: 10,
    dataPrevista: "2099-12-10",
    origem: "Manual",
    status: "Concluído",
  },
];

const animaisTeste = [
  {
    id: 10,
    identificacao: "Mimosa",
    especie: "Bovino",
    status: "Ativo",
  },
];

function configurarDados() {
  vi.mocked(useLiveQuery)
    .mockReturnValueOnce(lembretesTeste as never)
    .mockReturnValueOnce(animaisTeste as never);
}

describe("Lembretes", () => {
  const navegar = vi.fn();

  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    vi.mocked(useNavigate).mockReturnValue(navegar);
    configurarDados();

    vi.mocked(db.lembretes.update).mockResolvedValue(1);
    vi.mocked(db.animals.update).mockResolvedValue(1);
    vi.mocked(db.animals.get).mockResolvedValue(animaisTeste[0] as never);
    vi.mocked(eventService.registrar).mockResolvedValue(undefined);
  });

  it("deve renderizar o título e a quantidade de lembretes pendentes", () => {
    render(<Lembretes />);

    expect(
      screen.getByRole("heading", { name: "Lembretes" })
    ).toBeInTheDocument();

    expect(screen.getByText("2 pendentes")).toBeInTheDocument();
  });

  it("deve mostrar apenas os lembretes pendentes inicialmente", () => {
    render(<Lembretes />);

    expect(screen.getByText("Vacinação da Mimosa")).toBeInTheDocument();
    expect(screen.getByText("Parto previsto da Mimosa")).toBeInTheDocument();
    expect(screen.queryByText("Vacinação antiga")).not.toBeInTheDocument();
  });

  it("deve filtrar lembretes concluídos", () => {
    render(<Lembretes />);

    fireEvent.change(screen.getByLabelText("Exibir"), {
      target: { value: "Concluído" },
    });

    expect(screen.getByText("Vacinação antiga")).toBeInTheDocument();
    expect(screen.queryByText("Vacinação da Mimosa")).not.toBeInTheDocument();
  });

  it("deve exibir o nome do animal associado ao lembrete", () => {
    render(<Lembretes />);

    expect(screen.getAllByText("Mimosa").length).toBeGreaterThan(0);
  });

  it("deve abrir o modal de confirmação ao clicar em Concluir", () => {
    render(<Lembretes />);

    const botoes = screen.getAllByRole("button", { name: /Concluir/i });
    fireEvent.click(botoes[0]);

    expect(
      screen.getByRole("dialog", { name: "Concluir lembrete?" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /Sim, concluir/i })
    ).toBeInTheDocument();
  });

  it("deve atualizar o status ao concluir um lembrete comum", async () => {
    render(<Lembretes />);

    fireEvent.click(
      screen.getAllByRole("button", { name: /Concluir/i })[0]
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Sim, concluir/i })
    );

    await waitFor(() => {
      expect(db.lembretes.update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          status: "Concluído",
          concluido: true,
          dataConclusao: expect.any(String),
        })
      );
    });
  });

  it("deve cancelar um lembrete comum sem registrar perda gestacional", async () => {
    render(<Lembretes />);

    fireEvent.click(
      screen.getAllByRole("button", { name: /Cancelar/i })[0]
    );

    await waitFor(() => {
      expect(db.lembretes.update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          status: "Cancelado",
          concluido: false,
        })
      );
    });

    expect(eventService.registrar).not.toHaveBeenCalled();
  });

  it("deve pedir confirmação especial ao cancelar um parto previsto", () => {
    render(<Lembretes />);

    fireEvent.click(
      screen.getAllByRole("button", { name: /Cancelar/i })[1]
    );

    expect(
      screen.getByRole("dialog", {
        name: /Deseja registrar perda gestacional/i,
      })
    ).toBeInTheDocument();
  });

  it("deve registrar perda gestacional e cancelar o lembrete após confirmação", async () => {
    render(<Lembretes />);

    fireEvent.click(
      screen.getAllByRole("button", { name: /Cancelar/i })[1]
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /Sim, registrar perda gestacional/i,
      })
    );

    await waitFor(() => {
      expect(eventService.registrar).toHaveBeenCalledWith(
        expect.objectContaining({
          animalId: 10,
          tipoEvento: "Perda Gestacional",
          detalhes: {},
        })
      );
    });

    expect(db.animals.update).toHaveBeenCalledWith(
      10,
      { situacaoGestacional: "Não gestante" }
    );

    expect(db.lembretes.update).toHaveBeenCalledWith(
      2,
      expect.objectContaining({
        status: "Cancelado",
        concluido: false,
      })
    );
  });

  it("deve navegar para o cadastro do filhote após concluir um parto", async () => {
    render(<Lembretes />);

    fireEvent.click(
      screen.getAllByRole("button", { name: /Concluir/i })[1]
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Sim, concluir/i })
    );

    await waitFor(() => {
      expect(eventService.registrar).toHaveBeenCalledWith(
        expect.objectContaining({
          animalId: 10,
          tipoEvento: "Parto",
        })
      );
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Cadastrar filhote/i })
    );

    expect(navegar).toHaveBeenCalledWith(
      "/animals/register",
      {
        state: expect.objectContaining({
          maeId: 10,
          dataNascimento: expect.any(String),
        }),
      }
    );
  });

  it("deve exibir mensagem de erro se a atualização do lembrete falhar", async () => {
    vi.mocked(db.lembretes.update).mockRejectedValueOnce(
      new Error("Falha ao atualizar")
    );

    render(<Lembretes />);

    fireEvent.click(
      screen.getAllByRole("button", { name: /Concluir/i })[0]
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Sim, concluir/i })
    );

    expect(
      await screen.findByText("Falha ao atualizar")
    ).toBeInTheDocument();
  });
});