import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  PawPrint,
  CalendarDays,
  Bell,
  ChartColumn,
  Settings,
} from "lucide-react";

import "../styles/sidebar.css";

interface SidebarProps {
  open: boolean;
}

export default function Sidebar({ open }: SidebarProps) {
  const menuItems = [
    {
      title: "Dashboard",
      icon: <LayoutDashboard size={22} />,
      path: "/",
    },
    {
      title: "Animais",
      icon: <PawPrint size={22} />,
      path: "/animals",
    },
    {
      title: "Eventos",
      icon: <CalendarDays size={22} />,
      path: "/eventos",
    },
    {
      title: "Lembretes",
      icon: <Bell size={22} />,
      path: "/lembretes",
    },
    {
      title: "Relatórios",
      icon: <ChartColumn size={22} />,
      path: "/relatorios",
    },
    {
      title: "Configurações",
      icon: <Settings size={22} />,
      path: "/configuracoes",
    },
  ];

  return (
    <aside className={open ? "sidebar open" : "sidebar"}>

      <div className="sidebar-logo">

        <div className="logo-circle">
          🐄
        </div>

        {open && (
          <div className="logo-text">
            <h2>Gestão Animal</h2>
            <span>Sistema Rural</span>
          </div>
        )}

      </div>

      <nav className="sidebar-nav">

        {menuItems.map((item) => (

          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) =>
              isActive
                ? "sidebar-item active"
                : "sidebar-item"
            }
          >

            <div className="sidebar-icon">
              {item.icon}
            </div>

            {open && (
              <span>{item.title}</span>
            )}

          </NavLink>

        ))}

      </nav>

    </aside>
  );
}