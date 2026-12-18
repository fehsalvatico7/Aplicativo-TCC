import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import EventsList from "../pages/EventsList";
import { useLiveQuery } from "dexie-react-hooks";
import { eventService } from "../services/eventService";

vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: vi.fn(),
}));

vi.mock("../database/db", () => ({
  db: {
    eventos: {
      orderBy: vi.fn(() => ({
        reverse: vi.fn(() => ({
          toArray: vi.fn(),
        })),
      })),
    },
    animals: {
      toArray: vi.fn(),
    },
  },
}));

vi.mock("react-router-dom", () => ({
  Link: ({
    to,
    children,
    ...props
  }: {
    to: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("../services/eventService", () => ({
  eventService: {
    excluir: vi.fn(),
  },
}));

vi.mock("../utils/date", () => ({
  formatarData: vi.fn((data: string) => `Formatada: ${data}`),
}));

const eventosTeste = [
  {
    id: 1,
    animalId: 10,
    dataEvento: "2026-10-20",
    especie: "Bovino",
    tipoEvento: "Pesagem",
    descricao: "Peso de rotina",
  },
  {
    id: 2,
    animalId: 20,
    dataEvento: "2026-10-19",
    tipoEvento: "Vacinação",
    descricao: "",
  },
];

const animaisTeste = [
  {
    id: 10,
    identificacao: "Mimosa",
    especie: "Bovino",
  },
  {
    id: 20,
    identificacao: "Estrela",
    especie: "Equino",
  },
];

describe("EventsList", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(useLiveQuery)
      .mockReturnValueOnce(eventosTeste as never)
      .mockReturnValueOnce(animaisTeste as never);

    vi.mocked(eventService.excluir).mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("deve renderizar o título, a quantidade de registros e o botão de novo evento", () => {
    render(<EventsList />);

    expect(
      screen.getByRole("heading", { name: "Eventos" })
    ).toBeInTheDocument();

    expect(screen.getByText("2 registros")).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /Novo evento/i })
    ).toHaveAttribute("href", "/events");
  });

  it("deve exibir os eventos e os dados dos animais correspondentes", () => {
    render(<EventsList />);

    expect(screen.getByText("Mimosa")).toBeInTheDocument();
    expect(screen.getByText("Estrela")).toBeInTheDocument();

    expect(screen.getByText("Bovino")).toBeInTheDocument();
    expect(screen.getByText("Equino")).toBeInTheDocument();

    expect(screen.getByText("Pesagem")).toBeInTheDocument();
    expect(screen.getByText("Vacinação")).toBeInTheDocument();

    expect(screen.getByText("Peso de rotina")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(1);
  });

  it("deve exibir uma mensagem alternativa quando o animal não for encontrado", () => {
    vi.mocked(useLiveQuery)
      .mockReset()
      .mockReturnValueOnce([
        {
          id: 3,
          animalId: 999,
          dataEvento: "2026-10-18",
          tipoEvento: "Observação",
          descricao: "",
        },
      ] as never)
      .mockReturnValueOnce([] as never);

    render(<EventsList />);

    expect(screen.getByText("Não informada")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
  });

  it("deve excluir um evento quando a exclusão for confirmada", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(<EventsList />);

    fireEvent.click(
      screen.getAllByRole("button", { name: "Excluir evento" })[0]
    );

    expect(window.confirm).toHaveBeenCalledWith(
      "Excluir este evento? Lembretes vinculados também serão removidos."
    );

    await waitFor(() => {
      expect(eventService.excluir).toHaveBeenCalledWith(1);
    });
  });

  it("não deve excluir um evento quando a exclusão for cancelada", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);

    render(<EventsList />);

    fireEvent.click(
      screen.getAllByRole("button", { name: "Excluir evento" })[0]
    );

    expect(window.confirm).toHaveBeenCalled();

    await waitFor(() => {
      expect(eventService.excluir).not.toHaveBeenCalled();
    });
  });
});