import type { DashboardFilters as Filters } from "../../models/Dashboard";
import { ESPECIES } from "../../utils/especies";
export default function DashboardFilters({value,onChange}:{value:Filters;onChange:(v:Filters)=>void}){return <div className="dashboard-filters">
<label>Espécie<select value={value.especie} onChange={e=>onChange({...value,especie:e.target.value})}><option>Todas</option>{ESPECIES.map(e=><option key={e.nome}>{e.nome}</option>)}</select></label>
<label>Período<select value={value.periodo} onChange={e=>onChange({...value,periodo:e.target.value as Filters["periodo"]})}><option value="30">30 dias</option><option value="90">90 dias</option><option value="365">12 meses</option><option value="todos">Todo período</option></select></label>
<label>Status<select value={value.status} onChange={e=>onChange({...value,status:e.target.value})}><option>Todos</option><option>Ativo</option><option>Vendido</option><option>Transferido</option><option>Óbito</option></select></label>
</div>}
