export type SexoAnimal = "Macho" | "Fêmea";

export type StatusAnimal =
  | "Ativo"
  | "Vendido"
  | "Transferido"
  | "Óbito";

export type AptidaoAnimal =
  | "Leite"
  | "Corte"
  | "Dupla Aptidão";

export type CategoriaAnimal =
  | "Bezerro(a)"
  | "Novilho(a)"
  | "Vaca/Matriz"
  | "Touro/Garrote";

export type SituacaoGestacional =
  | "Não gestante"
  | "Inseminada"
  | "Prenha";

export type SituacaoLactacao =
  | "Lactante"
  | "Seca"
  | "Não se aplica";

export interface Animal {
  id?: number;

  identificacao: string;
  especie: string;
  raca?: string;
  sexo: SexoAnimal;

  // Novos campos de controle zootécnico
  aptidao?: AptidaoAnimal;
  categoria?: CategoriaAnimal;

  dataNascimento?: string;
  peso?: number;

  status: StatusAnimal;

  origem?: string;
  localizacao?: string;

  maeId?: number;
  paiId?: number;

  situacaoGestacional?: SituacaoGestacional;
  situacaoLactacao?: SituacaoLactacao;

  observacoes?: string;

  dataCadastro?: string;
  dataAtualizacao?: string;

  foto?: Blob;
  fotoNome?: string;
  fotoTipo?: string;
}