import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../database/db";
import type { DashboardFilters } from "../models/Dashboard";
export function useDashboardData(filters:DashboardFilters){
 return useLiveQuery(async()=>{
  const [animals,eventos,lembretes]=await Promise.all([db.animals.toArray(),db.eventos.toArray(),db.lembretes.toArray()]);
  const limite=filters.periodo==="todos"?null:new Date(Date.now()-Number(filters.periodo)*86400000);
  const filteredAnimals=animals.filter(a=>(filters.especie==="Todas"||a.especie===filters.especie)&&(filters.status==="Todos"||a.status===filters.status));
  const ids=new Set(filteredAnimals.map(a=>a.id));
  const filteredEvents=eventos.filter(e=>ids.has(e.animalId)&&(!limite||new Date(e.dataEvento)>=limite));
  return {animals:filteredAnimals,eventos:filteredEvents,lembretes:lembretes.filter(l=>!l.animalId||ids.has(l.animalId))};
 },[filters.especie,filters.periodo,filters.status],{animals:[],eventos:[],lembretes:[]});
}
