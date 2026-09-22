export const hojeISO = () => new Date().toISOString().slice(0, 10);
export const agoraISO = () => new Date().toISOString();
export function formatarData(data?: string) { return data ? new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR") : "—"; }
export function adicionarDias(data: string, dias: number) { const d = new Date(`${data}T12:00:00`); d.setDate(d.getDate() + dias); return d.toISOString().slice(0,10); }
