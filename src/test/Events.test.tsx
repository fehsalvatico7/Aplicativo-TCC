
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";

import "@testing-library/jest-dom/vitest";

import Events from "../pages/Events";
import { useLiveQuery } from "dexie-react-hooks";
import { eventService } from "../services/eventService";

vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: vi.fn(),
}));

vi.mock("../database/db", () => ({
  db: {
    animals: {},
    eventos: {},
    lembretes: {
      add: vi.fn(),
    },
  },
}));

vi.mock("../services/eventService", () => ({
  eventService: {
    registrar: vi.fn(),
  },
}));

vi.mock("../utils/reproduction", () => ({
  possuiControleReprodutivo: () => false,
}));

const animaisTeste = [
  {
    id: 1,
    identificacao: "Mimosa",
    especie: "Bovino",
    sexo: "Fêmea",
    status: "Ativo",
  },
];

function renderizarEventos() {
  return render(<Events />);
}

function preencherEventoPesagem() {
  fireEvent.change(
    screen.getAllByLabelText(/Espécie/)[0],
    { target: { value: "Bovino" } }
  );

  fireEvent.change(
    screen.getByLabelText(/Animal/),
    { target: { value: "1" } }
  );

  fireEvent.change(
    screen.getByLabelText(/Evento/),
    { target: { value: "Pesagem" } }
  );

  fireEvent.change(
    screen.getByLabelText(/Data/),
    { target: { value: "2026-10-21" } }
  );

  fireEvent.change(
    screen.getByLabelText(/Peso \(kg\)/),
    { target: { value: "450" } }
  );

  fireEvent.change(
    screen.getByLabelText(/Observações gerais/),
    { target: { value: "Pesagem de rotina" } }
  );
}

describe("Events", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(useLiveQuery).mockReturnValue(
      animaisTeste as never
    );
  });

  it("deve exibir a tela de eventos", () => {
    renderizarEventos();

    expect(
      screen.getByRole("heading", {
        name: "Eventos",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: /Registrar evento/,
      })
    ).toBeInTheDocument();
  });

  it("deve registrar um evento de pesagem", async () => {
    vi.mocked(eventService.registrar)
      .mockResolvedValue(undefined as never);

    renderizarEventos();

    preencherEventoPesagem();

    fireEvent.click(
      screen.getByRole("button", {
        name: /Registrar evento/,
      })
    );

    await waitFor(() => {
      expect(eventService.registrar).toHaveBeenCalledWith({
        animalId: 1,
        tipoEvento: "Pesagem",
        dataEvento: "2026-10-21",
        descricao: "Pesagem de rotina",
        detalhes: {
          peso: 450,
        },
      });
    });

    expect(
      await screen.findByText(
        "Evento registrado com sucesso."
      )
    ).toBeInTheDocument();
  });

  it("deve impedir o registro sem selecionar um animal", async () => {
    renderizarEventos();

    const botao = screen.getByRole("button", {
      name: /Registrar evento/,
    });

    // Dispara o submit diretamente para testar
    // a validação implementada no componente.
    fireEvent.submit(botao.closest("form")!);

    expect(
      await screen.findByText("Selecione um animal.")
    ).toBeInTheDocument();

    expect(eventService.registrar).not.toHaveBeenCalled();
  });

  it("deve exibir erro quando o serviço falhar", async () => {
    vi.mocked(eventService.registrar)
      .mockRejectedValue(
        new Error("Falha ao salvar evento")
      );

    renderizarEventos();

    preencherEventoPesagem();

    fireEvent.click(
      screen.getByRole("button", {
        name: /Registrar evento/,
      })
    );

    expect(
      await screen.findByText("Falha ao salvar evento")
    ).toBeInTheDocument();
  });
});
