import type { Animal } from "../models/Animal";

function normalizar(value?: string): string {
  return (
    value
      ?.trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") ?? ""
  );
}

export function possuiControleReprodutivo(
  animal: Pick<Animal, "especie" | "sexo">
): boolean {
  const especie = normalizar(animal.especie);
  const sexo = normalizar(animal.sexo);

  const especiesComControle = ["bovino", "caprino"];

  return especiesComControle.includes(especie) && sexo === "femea";
}

export function podeInseminar(
  animal: Animal
): boolean {
  return (
    possuiControleReprodutivo(animal) &&
    animal.situacaoGestacional !== "Prenha"
  );
}

export function podeConfirmarGestacao(
  animal: Animal
): boolean {
  return (
    possuiControleReprodutivo(animal) &&
    animal.situacaoGestacional === "Inseminada"
  );
}

export function podeRegistrarParto(
  animal: Animal
): boolean {
  return (
    possuiControleReprodutivo(animal) &&
    animal.situacaoGestacional === "Prenha"
  );
}

export function podeRegistrarSecagem(
  animal: Animal
): boolean {
  return (
    possuiControleReprodutivo(animal) &&
    animal.situacaoLactacao === "Lactante"
  );
}