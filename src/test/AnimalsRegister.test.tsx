import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import { useLiveQuery } from "dexie-react-hooks";
import { useLocation, useNavigate } from "react-router-dom";

import AnimalsRegister from "../pages/AnimalsRegister";
import { animalService } from "../services/animalService";

vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(),
  useLocation: vi.fn(),
}));

vi.mock("../database/db", () => ({
  db: {
    animals: {
      get: vi.fn(),
      toArray: vi.fn(),
    },
  },
}));

vi.mock("../services/animalService", () => ({
  animalService: {
    criar: vi.fn(),
  },
}));

vi.mock("../utils/especies", () => ({
  ESPECIES: [
    { nome: "Bovino" },
    { nome: "Equino" },
    { nome: "Suíno" },
    { nome: "Ovino" },
    { nome: "Caprino" },
  ],
}));

const navegar = vi.fn();

let estadoLocal: {
  maeId?: number;
  dataNascimento?: string;
} | null = null;

let resultadoMae: Record<string, unknown> | undefined;
let chamadasLiveQuery = 0;

const animaisTeste = [
  {
    id: 10,
    identificacao: "Matriz 10",
    especie: "Bovino",
    raca: "Holandesa",
    sexo: "Fêmea",
    aptidao: "Leite",
    categoria: "Vaca/Matriz",
    status: "Ativo",
  },
  {
    id: 11,
    identificacao: "Reprodutor 11",
    especie: "Bovino",
    raca: "Nelore",
    sexo: "Macho",
    status: "Ativo",
  },
  {
    id: 12,
    identificacao: "Égua 12",
    especie: "Equino",
    raca: "Crioulo",
    sexo: "Fêmea",
    status: "Ativo",
  },
];

function preencherCadastro() {
  fireEvent.change(screen.getByLabelText("Identificação *"), {
    target: { value: "  017  " },
  });

  fireEvent.change(screen.getByLabelText("Sexo *"), {
    target: { value: "Macho" },
  });

  fireEvent.change(screen.getByLabelText("Data de nascimento *"), {
    target: { value: "2026-01-15" },
  });
}

function enviarFormulario() {
  const botao = screen.getByRole("button", {
    name: "Salvar animal",
  });

  fireEvent.submit(botao.closest("form")!);
}

describe("Página AnimalsRegister", () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    estadoLocal = null;
    resultadoMae = undefined;
    chamadasLiveQuery = 0;

    vi.mocked(useNavigate).mockReturnValue(navegar as never);

    vi.mocked(useLocation).mockReturnValue({
      state: estadoLocal,
      pathname: "/animals/register",
      search: "",
      hash: "",
      key: "default",
    });

    vi.mocked(useLiveQuery).mockImplementation(() => {
      const chamadaAtual = chamadasLiveQuery++ % 2;

      if (chamadaAtual === 0) {
        return resultadoMae as never;
      }

      return animaisTeste as never;
    });

    vi.mocked(animalService.criar).mockResolvedValue(undefined as never);
  });

  it("deve renderizar o título e as seções do formulário", () => {
    render(<AnimalsRegister />);

    expect(
      screen.getByRole("heading", { name: "Cadastro de animal" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Identificação e Finalidade",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Origem e genealogia" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Salvar animal" })
    ).toBeInTheDocument();
  });

  it("deve iniciar com Bovino como espécie padrão", () => {
    render(<AnimalsRegister />);

    expect(screen.getByLabelText("Espécie *")).toHaveValue("Bovino");
  });

  it("deve exibir as categorias bovinas conforme o sexo", () => {
    render(<AnimalsRegister />);

    fireEvent.change(screen.getByLabelText("Sexo *"), {
      target: { value: "Macho" },
    });

    expect(
      screen.getByRole("option", { name: "Bezerro" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("option", { name: "Touro / Reprodutor" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Sexo *"), {
      target: { value: "Fêmea" },
    });

    expect(
      screen.getByRole("option", { name: "Bezerra" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("option", { name: "Vaca / Matriz" })
    ).toBeInTheDocument();
  });

  it("deve exibir o controle reprodutivo para fêmeas bovinas", () => {
    render(<AnimalsRegister />);

    fireEvent.change(screen.getByLabelText("Sexo *"), {
      target: { value: "Fêmea" },
    });

    expect(
      screen.getByRole("heading", {
        name: "Controle reprodutivo e Lactação",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Aptidão / Finalidade *")
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Situação de lactação *")
    ).toBeInTheDocument();
  });

  it("deve ocultar o controle reprodutivo para outras espécies", () => {
    render(<AnimalsRegister />);

    fireEvent.change(screen.getByLabelText("Espécie *"), {
      target: { value: "Equino" },
    });

    fireEvent.change(screen.getByLabelText("Sexo *"), {
      target: { value: "Fêmea" },
    });

    expect(
      screen.queryByRole("heading", {
        name: "Controle reprodutivo e Lactação",
      })
    ).not.toBeInTheDocument();
  });

  it("deve listar somente mães e pais da mesma espécie", () => {
    render(<AnimalsRegister />);

    const selectMae = screen.getByLabelText("Mãe");
    const selectPai = screen.getByLabelText("Pai");

    expect(
      screen.getByRole("option", { name: "Matriz 10" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("option", { name: "Reprodutor 11" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Espécie *"), {
      target: { value: "Equino" },
    });

    expect(selectMae).toHaveValue("");
    expect(selectPai).toHaveValue("");

    expect(
      screen.getByRole("option", { name: "Égua 12" })
    ).toBeInTheDocument();
  });

  it("deve exibir erro quando a identificação estiver vazia", async () => {
    render(<AnimalsRegister />);

    enviarFormulario();

    expect(
      await screen.findByText("Informe a identificação do animal.")
    ).toBeInTheDocument();

    expect(animalService.criar).not.toHaveBeenCalled();
  });

  it("deve validar o sexo do animal", async () => {
    render(<AnimalsRegister />);

    fireEvent.change(screen.getByLabelText("Identificação *"), {
      target: { value: "017" },
    });

    fireEvent.change(screen.getByLabelText("Data de nascimento *"), {
      target: { value: "2026-01-15" },
    });

    enviarFormulario();

    expect(
      await screen.findByText("Informe o sexo do animal.")
    ).toBeInTheDocument();

    expect(animalService.criar).not.toHaveBeenCalled();
  });

  it("deve validar a data de nascimento", async () => {
    render(<AnimalsRegister />);

    fireEvent.change(screen.getByLabelText("Identificação *"), {
      target: { value: "017" },
    });

    fireEvent.change(screen.getByLabelText("Sexo *"), {
      target: { value: "Macho" },
    });

    enviarFormulario();

    expect(
      await screen.findByText("Informe a data de nascimento.")
    ).toBeInTheDocument();

    expect(animalService.criar).not.toHaveBeenCalled();
  });

  it("deve cadastrar um animal válido e navegar para a listagem", async () => {
    render(<AnimalsRegister />);

    preencherCadastro();
    enviarFormulario();

    await waitFor(() => {
      expect(animalService.criar).toHaveBeenCalledTimes(1);
    });

    expect(animalService.criar).toHaveBeenCalledWith(
      expect.objectContaining({
        identificacao: "017",
        especie: "Bovino",
        sexo: "Macho",
        dataNascimento: "2026-01-15",
        status: "Ativo",
        situacaoGestacional: "Não gestante",
        situacaoLactacao: "Não se aplica",
      })
    );

    expect(navegar).toHaveBeenCalledWith("/animals");
  });

  it("deve exibir erro quando o serviço de cadastro falhar", async () => {
    vi.mocked(animalService.criar).mockRejectedValueOnce(
      new Error("Falha ao salvar no banco")
    );

    render(<AnimalsRegister />);

    preencherCadastro();
    enviarFormulario();

    expect(
      await screen.findByText("Falha ao salvar no banco")
    ).toBeInTheDocument();
  });

  it("deve rejeitar arquivos que não sejam imagens", async () => {
    render(<AnimalsRegister />);

    const arquivo = new File(["conteúdo"], "documento.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(screen.getByLabelText(/Escolher foto/i), {
      target: { files: [arquivo] },
    });

    // O input é associado à label "Escolher foto".
    // Se necessário, selecione-o diretamente pelo ID:
    // document.getElementById("animal-photo")

    expect(
      await screen.findByText(
        "Selecione um arquivo de imagem válido."
      )
    ).toBeInTheDocument();

    expect(animalService.criar).not.toHaveBeenCalled();
  });

  it("deve navegar para a tela anterior ao clicar em Cancelar", () => {
    render(<AnimalsRegister />);

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(navegar).toHaveBeenCalledWith(-1);
  });

  it("deve preencher a data de nascimento recebida pela navegação", () => {
    estadoLocal = {
      dataNascimento: "2026-03-10",
    };

    vi.mocked(useLocation).mockReturnValue({
      state: estadoLocal,
      pathname: "/animals/register",
      search: "",
      hash: "",
      key: "default",
    });

    render(<AnimalsRegister />);

    expect(screen.getByLabelText("Data de nascimento *")).toHaveValue(
      "2026-03-10"
    );
  });

  it("deve abrir o modal de parto múltiplo após cadastrar um animal com mãe", async () => {
    estadoLocal = {
      maeId: 10,
      dataNascimento: "2026-03-10",
    };

    resultadoMae = animaisTeste[0];

    vi.mocked(useLocation).mockReturnValue({
      state: estadoLocal,
      pathname: "/animals/register",
      search: "",
      hash: "",
      key: "default",
    });

    render(<AnimalsRegister />);

    await waitFor(() => {
      expect(screen.getByLabelText("Mãe")).toHaveValue("10");
    });

    fireEvent.change(screen.getByLabelText("Identificação *"), {
      target: { value: "Bezerro 017" },
    });

    fireEvent.change(screen.getByLabelText("Sexo *"), {
      target: { value: "Macho" },
    });

    enviarFormulario();

    expect(
      await screen.findByRole("heading", {
        name: "Regime de Parto Múltiplo / Gemelaridade",
      })
    ).toBeInTheDocument();

    expect(navegar).not.toHaveBeenCalledWith("/animals");
  });

  it("deve permitir finalizar o cadastro pelo modal de parto múltiplo", async () => {
    estadoLocal = { maeId: 10 };
    resultadoMae = animaisTeste[0];

    vi.mocked(useLocation).mockReturnValue({
      state: estadoLocal,
      pathname: "/animals/register",
      search: "",
      hash: "",
      key: "default",
    });

    render(<AnimalsRegister />);

    await waitFor(() => {
      expect(screen.getByLabelText("Mãe")).toHaveValue("10");
    });

    fireEvent.change(screen.getByLabelText("Identificação *"), {
      target: { value: "Bezerro 018" },
    });

    fireEvent.change(screen.getByLabelText("Sexo *"), {
      target: { value: "Macho" },
    });

    enviarFormulario();

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Não, finalizar cadastro",
      })
    );

    expect(navegar).toHaveBeenCalledWith("/animals");
  });
});