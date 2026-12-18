import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Reports from "../pages/Reports";
import { useLiveQuery } from "dexie-react-hooks";
import html2pdf from "html2pdf.js";

vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: vi.fn(),
}));

vi.mock("../database/db", () => ({
  db: {
    animals: { toArray: vi.fn() },
    eventos: { toArray: vi.fn() },
    lembretes: { toArray: vi.fn() },
  },
}));

vi.mock("html2pdf.js", () => ({
  default: vi.fn(),
}));

vi.mock("../utils/date", () => ({
  formatarData: (data: string) => `Data ${data}`,
}));

vi.mock("../utils/reproduction", () => ({
  possuiControleReprodutivo: (animal: { especie?: string }) =>
    animal.especie === "Bovino",
}));

const animaisTeste = [
  {
    id: 1,
    identificacao: "Mimosa",
    especie: "Bovino",
    raca: "Holandesa",
    sexo: "Fêmea",
    dataNascimento: "2022-01-15",
    peso: 450,
    situacaoGestacional: "Prenha",
    situacaoLactacao: "Lactante",
    status: "Ativo",
    localizacao: "Pasto A",
  },
  {
    id: 2,
    identificacao: "Trovão",
    especie: "Equino",
    raca: "Crioulo",
    sexo: "Macho",
    dataNascimento: "2020-06-10",
    peso: 380,
    status: "Vendido",
    localizacao: "Piquete B",
  },
];

const eventosTeste = [
  {
    id: 10,
    animalId: 1,
    dataEvento: "2026-10-20",
    especie: "Bovino",
    tipoEvento: "Pesagem",
    descricao: "Pesagem de rotina",
  },
  {
    id: 11,
    animalId: 2,
    dataEvento: "2026-10-15",
    especie: "Equino",
    tipoEvento: "Vacinação",
    descricao: "Vacina aplicada",
  },
];

const lembretesTeste = [
  { id: 20, animalId: 1, status: "Pendente" },
  { id: 21, animalId: 2, status: "Concluído" },
];

function configurarDados() {
  vi.mocked(useLiveQuery)
    .mockReturnValueOnce(animaisTeste as never)
    .mockReturnValueOnce(eventosTeste as never)
    .mockReturnValueOnce(lembretesTeste as never);
}

describe("Reports", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    configurarDados();

    vi.mocked(html2pdf).mockReturnValue({
      set: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      save: vi.fn().mockResolvedValue(undefined),
    } as never);
  });

  it("deve renderizar o título e os botões de exportação", () => {
    render(<Reports />);

    expect(
      screen.getByRole("heading", { name: "Relatórios" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /Imprimir/i })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /Baixar PDF/i })
    ).toBeInTheDocument();
  });

  it("deve exibir o relatório de rebanho por padrão", () => {
    render(<Reports />);

    expect(
      screen.getByRole("heading", { name: "Animais da propriedade" })
    ).toBeInTheDocument();

    expect(screen.getByText("Mimosa")).toBeInTheDocument();
    expect(screen.getByText("Trovão")).toBeInTheDocument();
  });

  it("deve calcular corretamente os indicadores do rebanho", () => {
    render(<Reports />);

    expect(screen.getByText("Animais")).toBeInTheDocument();
    expect(screen.getByText("Ativos")).toBeInTheDocument();
    expect(screen.getByText("Fêmeas")).toBeInTheDocument();
    expect(screen.getByText("Machos")).toBeInTheDocument();
    expect(screen.getByText("Prenhes")).toBeInTheDocument();
    expect(screen.getByText("Lactantes")).toBeInTheDocument();
    expect(screen.getByText("Alertas")).toBeInTheDocument();

    expect(screen.getByText("2", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByText("1", { selector: "strong" })).toBeInTheDocument();
  });

  it("deve filtrar os animais por espécie", () => {
    render(<Reports />);

    fireEvent.change(screen.getByLabelText("Espécie"), {
      target: { value: "Bovino" },
    });

    expect(screen.getByText("Mimosa")).toBeInTheDocument();
    expect(screen.queryByText("Trovão")).not.toBeInTheDocument();
  });

  it("deve filtrar os animais por status", () => {
    render(<Reports />);

    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "Vendido" },
    });

    expect(screen.getByText("Trovão")).toBeInTheDocument();
    expect(screen.queryByText("Mimosa")).not.toBeInTheDocument();
  });

  it("deve alternar para o relatório de eventos", () => {
    render(<Reports />);

    fireEvent.click(screen.getByRole("button", { name: /^Eventos$/i }));

    expect(
      screen.getByRole("heading", { name: "Eventos registrados" })
    ).toBeInTheDocument();

    expect(screen.getByText("Pesagem de rotina")).toBeInTheDocument();
    expect(screen.getByText("Vacina aplicada")).toBeInTheDocument();

    expect(screen.getByLabelText("Data inicial")).toBeInTheDocument();
    expect(screen.getByLabelText("Data final")).toBeInTheDocument();
  });

  it("deve filtrar eventos pelo intervalo de datas", () => {
    render(<Reports />);

    fireEvent.click(screen.getByRole("button", { name: /^Eventos$/i }));

    fireEvent.change(screen.getByLabelText("Data inicial"), {
      target: { value: "2026-10-18" },
    });

    fireEvent.change(screen.getByLabelText("Data final"), {
      target: { value: "2026-10-21" },
    });

    expect(screen.getByText("Pesagem de rotina")).toBeInTheDocument();
    expect(screen.queryByText("Vacina aplicada")).not.toBeInTheDocument();
  });

  it("deve chamar a função de impressão ao clicar em Imprimir", () => {
    const imprimirMock = vi
      .spyOn(window, "print")
      .mockImplementation(() => {});

    render(<Reports />);

    fireEvent.click(screen.getByRole("button", { name: /Imprimir/i }));

    expect(imprimirMock).toHaveBeenCalledOnce();
  });

  it("deve iniciar a exportação PDF quando houver relatório para exportar", () => {
    render(<Reports />);

    fireEvent.click(screen.getByRole("button", { name: /Baixar PDF/i }));

    expect(html2pdf).toHaveBeenCalledOnce();
  });
});