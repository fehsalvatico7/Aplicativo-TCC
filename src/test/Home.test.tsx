import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Home from "../pages/Home";
import { useDashboardData } from "../hooks/useDashboardData";

vi.mock("../hooks/useDashboardData", () => ({
  useDashboardData: vi.fn(),
}));

vi.mock("../components/DashboardCards", () => ({
  default: (props: {
    totalAnimais: number;
    totalEventos: number;
    prenhes: number;
    lembretes: number;
  }) => (
    <div data-testid="dashboard-cards">
      <span>Animais: {props.totalAnimais}</span>
      <span>Eventos: {props.totalEventos}</span>
      <span>Prenhes: {props.prenhes}</span>
      <span>Lembretes: {props.lembretes}</span>
    </div>
  ),
}));

vi.mock("../components/dashboard/DashboardFilters", () => ({
  default: ({
    value,
    onChange,
  }: {
    value: { especie: string; periodo: string; status: string };
    onChange: (value: { especie: string; periodo: string; status: string }) => void;
  }) => (
    <div>
      <span data-testid="filtro-especie">{value.especie}</span>
      <button
        onClick={() =>
          onChange({ ...value, especie: "Bovino" })
        }
      >
        Filtrar bovinos
      </button>
    </div>
  ),
}));

vi.mock("../components/HerdSummary", () => ({
  default: () => <div>Resumo do rebanho</div>,
}));

vi.mock("../components/SmartAlerts", () => ({
  default: () => <div>Alertas inteligentes</div>,
}));

vi.mock("../components/DashboardChart", () => ({
  default: () => <div>Gráfico do dashboard</div>,
}));

vi.mock("../components/RecentAnimals", () => ({
  default: () => <div>Animais recentes</div>,
}));

vi.mock("../components/RecentEvents", () => ({
  default: () => <div>Eventos recentes</div>,
}));

vi.mock("../components/ActivityTimeline", () => ({
  default: () => <div>Linha do tempo de atividades</div>,
}));

const dadosTeste = {
  animals: [
    {
      id: 1,
      identificacao: "Mimosa",
      situacaoGestacional: "Prenha",
    },
    {
      id: 2,
      identificacao: "Estrela",
      situacaoGestacional: "Vazia",
    },
  ],
  eventos: [
    { id: 1, tipoEvento: "Pesagem" },
    { id: 2, tipoEvento: "Vacinação" },
  ],
  lembretes: [
    { id: 1, status: "Pendente" },
    { id: 2, status: "Concluído" },
    { id: 3, status: "Pendente" },
  ],
};

describe("Home", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useDashboardData).mockReturnValue(dadosTeste as never);
  });

  it("deve renderizar o título e a descrição do dashboard", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { name: "Dashboard" })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/Acompanhe rebanho/i)
    ).toBeInTheDocument();
  });

  it("deve exibir os totais corretos nos cards", () => {
    render(<Home />);

    expect(screen.getByText("Animais: 2")).toBeInTheDocument();
    expect(screen.getByText("Eventos: 2")).toBeInTheDocument();
    expect(screen.getByText("Prenhes: 1")).toBeInTheDocument();
    expect(screen.getByText("Lembretes: 2")).toBeInTheDocument();
  });

  it("deve renderizar as seções do dashboard", () => {
    render(<Home />);

    expect(screen.getByText("Resumo do rebanho")).toBeInTheDocument();
    expect(screen.getByText("Alertas inteligentes")).toBeInTheDocument();
    expect(screen.getByText("Gráfico do dashboard")).toBeInTheDocument();
    expect(screen.getByText("Animais recentes")).toBeInTheDocument();
    expect(screen.getByText("Eventos recentes")).toBeInTheDocument();
    expect(
      screen.getByText("Linha do tempo de atividades")
    ).toBeInTheDocument();
  });

  it("deve iniciar com os filtros padrão", () => {
    render(<Home />);

    expect(screen.getByTestId("filtro-especie")).toHaveTextContent("Todas");

    expect(useDashboardData).toHaveBeenCalledWith({
      especie: "Todas",
      periodo: "365",
      status: "Todos",
    });
  });

  it("deve atualizar a espécie selecionada ao alterar o filtro", () => {
    render(<Home />);

    fireEvent.click(
      screen.getByRole("button", { name: "Filtrar bovinos" })
    );

    expect(screen.getByTestId("filtro-especie")).toHaveTextContent("Bovino");

    expect(useDashboardData).toHaveBeenLastCalledWith({
      especie: "Bovino",
      periodo: "365",
      status: "Todos",
    });
  });
});