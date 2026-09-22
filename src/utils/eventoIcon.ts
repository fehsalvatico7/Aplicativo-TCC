// Ícone associado a cada tipo de evento. Centralizado aqui para evitar que
// EventsList, RecentEvents (e futuras telas) fiquem cada uma com sua própria
// cópia do switch e divirjam com o tempo.
export function obterIconeEvento(tipo: string): string {
  switch (tipo) {
    case "Vacinação":
      return "💉";
    case "Medicação":
      return "💊";
    case "Pesagem":
      return "⚖️";
    case "Inseminação":
      return "❤️";
    case "Nascimento":
      return "🐣";
    case "Venda":
      return "💰";
    case "Transferência":
      return "🚚";
    case "Óbito":
      return "⚫";
    default:
      return "📌";
  }
}
