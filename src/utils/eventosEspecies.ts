import type { Animal } from "../models/Animal";

export function obterEventosPermitidos(animal?: Animal) {

    const eventos = [
        "Vacinação",
        "Medicação",
        "Pesagem",
        "Reprodução",
        "Nascimento",
        "Transferência",
        "Venda",
        "Óbito",
        "Outro"
    ];

    if (animal?.sexo === "Fêmea") {

        eventos.splice(4, 0, "Inseminação");

    }

    return eventos;

}