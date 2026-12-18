import type {
  StatusAnimal,
  CategoriaAnimal,
  SituacaoGestacional,
  SituacaoLactacao,
} from "./Animal";

export const TIPOS_EVENTO = [
  "Vacinação",
  "Pesagem",
  "Doença",
  "Transferência",
  "Venda",
  "Óbito",

  "Inseminação",
  "Confirmação de Gestação",
  "Parto",
  "Perda Gestacional",

  "Ajuste de Lactação",
  "Indução de Lactação",

  "Outro",
] as const;

export type TipoEvento =
  (typeof TIPOS_EVENTO)[number];

export interface EventoDetalhes {
  peso?: number;

  // Sanidade
  doenca?: string;
  tratamento?: string;
  medicamento?: string;
  dose?: string;
  responsavel?: string;

  // Transferência
  destino?: string;

  // Venda
  valor?: number;

  // Óbito
  causa?: string;

  // Reprodução
  reprodutorId?: number;
  metodo?: string;
  resultado?: string;
  quantidadeFilhotes?: number;

  // Perda gestacional
  tipoPerda?: "Aborto" | "Perda de cria";
  motivo?: string;

  // Lactação
  situacaoLactacao?: "Seca" | "Lactante";
  protocolo?: string;

  // Geral
  observacoes?: string;
}

// Valores do cadastro do animal antes de um evento.
export interface EstadoAnteriorEvento {
  peso?: number | null;
  status?: StatusAnimal | null;
  localizacao?: string | null;
  categoria?: CategoriaAnimal | null;
  situacaoGestacional?: SituacaoGestacional | null;
  situacaoLactacao?: SituacaoLactacao | null;
}

// Valores que o evento aplicou ao cadastro do animal.
export interface EstadoAplicadoEvento {
  peso?: number | null;
  status?: StatusAnimal | null;
  localizacao?: string | null;
  categoria?: CategoriaAnimal | null;
  situacaoGestacional?: SituacaoGestacional | null;
  situacaoLactacao?: SituacaoLactacao | null;
}

export interface Evento {
  id?: number;
  animalId: number;
  especie: string;
  tipoEvento: TipoEvento;
  dataEvento: string;
  descricao?: string;
  detalhes?: EventoDetalhes;

  // Histórico necessário para restaurar o cadastro na exclusão.
  estadoAnterior?: EstadoAnteriorEvento;
  estadoAplicado?: EstadoAplicadoEvento;
}
