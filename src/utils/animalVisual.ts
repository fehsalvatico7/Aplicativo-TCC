export function getAnimalEmoji(especie?: string): string {
  const valor = especie
    ?.trim()
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  switch (valor) {
    case "bovino":
      return "🐄";

    case "suino":
      return "🐖";

    case "equino":
      return "🐎";

    case "ovino":
      return "🐑";

    case "caprino":
      return "🐐";

    default:
      return "🐾";
  }
}