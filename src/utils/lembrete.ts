import { db } from "../database/db";

export async function criarLembrete(
  animalId: number,
  tipo: string,
  titulo: string,
  descricao: string,
  dataPrevista: string
) {
  const agora = new Date().toISOString();

  await db.lembretes.add({
    animalId,

    tipo,

    titulo,

    descricao,

    dataPrevista,

    concluido: false,

    status: "Pendente",

    origem: "Manual",

    prioridade: "Média",

    dataCadastro: agora,

    dataAtualizacao: agora,
  });
}