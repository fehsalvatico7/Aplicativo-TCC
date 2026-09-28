import {
  Beef,
  CalendarDays,
  HeartHandshake,
  Bell,
} from "lucide-react";

interface DashboardCardsProps {
  totalAnimais: number;
  totalEventos: number;
  prenhes: number;
  lembretes: number;
}

export default function DashboardCards({
  totalAnimais,
  totalEventos,
  prenhes,
  lembretes,
}: DashboardCardsProps) {
  const cards = [
    {
      Icon: Beef,
      label: "Animais",
      value: totalAnimais,
      color: "green",
    },
    {
      Icon: CalendarDays,
      label: "Eventos",
      value: totalEventos,
      color: "blue",
    },
    {
      Icon: HeartHandshake,
      label: "Prenhes",
      value: prenhes,
      color: "red",
    },
    {
      Icon: Bell,
      label: "Alertas",
      value: lembretes,
      color: "yellow",
    },
  ];

  return (
    <section className="dashboard-cards">
      {cards.map(
        ({ Icon, label, value, color }) => (
          <div
            className={`dashboard-card ${color}`}
            key={label}
          >
            <Icon size={30} />

            <div>
              <span>{label}</span>
              <h2>{value}</h2>
            </div>
          </div>
        )
      )}
    </section>
  );
}


