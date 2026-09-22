export type PrioridadeLembrete = "Baixa" | "Média" | "Alta" | "Crítica";
export type StatusLembrete = "Pendente" | "Concluído" | "Cancelado";
export type OrigemLembrete = "Manual" | "Evento" | "Sistema";
export interface Lembrete {
  id?: number;
  animalId?: number;
  eventoOrigemId?: number;
  tipo: string;
  titulo: string;
  descricao?: string;
  prioridade: PrioridadeLembrete;
  dataPrevista: string;
  dataConclusao?: string;
  status: StatusLembrete;
  origem: OrigemLembrete;
  concluido?: boolean;
  dataCadastro: string;
  dataAtualizacao: string;
}
