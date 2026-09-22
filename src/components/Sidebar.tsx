import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  PawPrint,
  CalendarDays,
  Bell,
  ChartColumn,
  Settings,
  X,
} from "lucide-react";

import "../styles/sidebar.css";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({
  open,
  onClose,
}: SidebarProps) {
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

  function handleMenuClick() {
    if (window.innerWidth <= 760) {
      onClose();
    }
  }

  return (
    <aside
      className={
        open
          ? "sidebar open"
          : "sidebar"
      }
    >
      <div className="sidebar-logo">
        <div className="logo-circle">
          🐄
        </div>

        {open && (
          <>
            <div className="logo-text">
              <h2>Gestão Animal</h2>
              <span>Sistema Rural</span>
            </div>

            <button
              type="button"
              className="sidebar-close"
              onClick={onClose}
              aria-label="Fechar menu"
              title="Fechar menu"
            >
              <X size={22} />
            </button>
          </>
        )}
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            onClick={handleMenuClick}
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