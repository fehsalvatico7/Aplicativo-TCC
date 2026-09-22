import { db } from "../database/db";
import type { Lembrete } from "../models/Lembrete";
import { agoraISO } from "../utils/date";
export const reminderService = {
  async criar(input: Omit<Lembrete,"id"|"dataCadastro"|"dataAtualizacao">) { const now=agoraISO(); return db.lembretes.add({...input,dataCadastro:now,dataAtualizacao:now}); },
  async concluir(id:number){ await db.lembretes.update(id,{status:"Concluído",concluido:true,dataConclusao:agoraISO(),dataAtualizacao:agoraISO()}); },
  async cancelar(id:number){ await db.lembretes.update(id,{status:"Cancelado",concluido:false,dataAtualizacao:agoraISO()}); },
  async editar(id:number, changes:Partial<Lembrete>){ await db.lembretes.update(id,{...changes,dataAtualizacao:agoraISO()}); },
};
