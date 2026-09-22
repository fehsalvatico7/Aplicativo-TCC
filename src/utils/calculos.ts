import { parametrosEspecies } from "./parametrosEspecies";

export function calcularDataPrevista(
  especie: string,
  dataEvento: string
) {

  const parametro = parametrosEspecies[especie];

  if (!parametro) {
    return null;
  }

  const data = new Date(dataEvento);

  data.setDate(
    data.getDate() + parametro.gestacao
  );

  return data.toISOString().split("T")[0];
}