import { useState } from "react";

import DashboardCards from "../components/DashboardCards";
import DashboardChart from "../components/DashboardChart";
import HerdSummary from "../components/HerdSummary";
import SmartAlerts from "../components/SmartAlerts";
import RecentAnimals from "../components/RecentAnimals";
import RecentEvents from "../components/RecentEvents";
import ActivityTimeline from "../components/ActivityTimeline";
import DashboardFilters from "../components/dashboard/DashboardFilters";

import { useDashboardData } from "../hooks/useDashboardData";

import type {
  DashboardFilters as Filters,
} from "../models/Dashboard";

export default function Home() {
  const [filters, setFilters] =
    useState<Filters>({
      especie: "Todas",
      periodo: "365",
      status: "Todos",
    });

  const data =
    useDashboardData(filters);

  const totalAnimais =
    data.animals.length;

  const totalEventos =
    data.eventos.length;

  const totalPrenhes =
    data.animals.filter(
      (animal) =>
        animal.situacaoGestacional ===
        "Prenha"
    ).length;

  const totalLembretesPendentes =
    data.lembretes.filter(
      (lembrete) =>
        lembrete.status ===
        "Pendente"
    ).length;

  return (
    <main className="home">
      <div className="page-header">
        <div>
          <span className="eyebrow">
            Visão operacional
          </span>

          <h1>Dashboard</h1>

          <p>
            Acompanhe rebanho,
            reprodução e atividades
            em um só lugar.
          </p>
        </div>

        <DashboardFilters
          value={filters}
          onChange={setFilters}
        />
      </div>

      <DashboardCards
        totalAnimais={
          totalAnimais
        }
        totalEventos={
          totalEventos
        }
        prenhes={
          totalPrenhes
        }
        lembretes={
          totalLembretesPendentes
        }
      />

      <div className="dashboard-row">
        <HerdSummary
          animals={data.animals}
          especieSelecionada={filters.especie}
        />

        <SmartAlerts
          lembretes={
            data.lembretes
          }
        />
      </div>

      <DashboardChart
        animals={data.animals}
        eventos={data.eventos}
        especieSelecionada={
          filters.especie
        }
      />

      <div className="dashboard-row">
        <RecentAnimals
          animals={data.animals}
        />

        <RecentEvents
          eventos={data.eventos}
          animals={data.animals}
        />
      </div>

      <ActivityTimeline
        eventos={data.eventos}
        animals={data.animals}
      />
    </main>
  );
}