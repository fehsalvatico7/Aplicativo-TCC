export interface EspecieOption {
  nome: string;
  emoji: string;
}

// Fonte única de verdade para as espécies suportadas pelo sistema.
// Qualquer tela que precise listar espécies (formulários, filtros, resumos)
// deve consumir esta lista em vez de repetir os valores manualmente.
export const ESPECIES: EspecieOption[] = [
  { nome: "Bovino", emoji: "🐄" },
  { nome: "Suíno", emoji: "🐖" },
  { nome: "Equino", emoji: "🐎" },
  { nome: "Ovino", emoji: "🐑" },
  { nome: "Caprino", emoji: "🐐" },
];

export const NOMES_ESPECIES = ESPECIES.map((e) => e.nome);
