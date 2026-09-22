import { db } from "../database/db";

export async function excluirEvento(id: number) {

    const evento = await db.eventos.get(id);

    if (!evento) return;

    // Se for uma inseminação, remove também o lembrete
    if (evento.tipoEvento === "Inseminação") {

        const lembrete = await db.lembretes
            .where("animalId")
            .equals(evento.animalId)
            .filter(l =>
                l.tipo === "Parto Previsto" &&
                !l.concluido
            )
            .first();

        if (lembrete) {

            await db.lembretes.delete(lembrete.id!);

        }

    }

    await db.eventos.delete(id);

}