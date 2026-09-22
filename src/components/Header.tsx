import {
  Menu,
  Bell,
  Search,
  UserCircle2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";

import { db } from "../database/db";

import "../styles/header.css";

interface HeaderProps {
  toggleSidebar: () => void;
}

export default function Header({
  toggleSidebar,
}: HeaderProps) {
  const navigate = useNavigate();

  const quantidadePendentes = useLiveQuery(
    () =>
      db.lembretes
        .where("status")
        .equals("Pendente")
        .count(),
    [],
    0
  );

  return (
    <header className="header">
      <div className="header-left">
        <button
          type="button"
          className="menu-button"
          onClick={toggleSidebar}
          aria-label="Abrir ou fechar menu"
        >
          <Menu size={24} />
        </button>

        <h2>Gestão Animal</h2>
      </div>

      <div className="header-center">
        <Search size={18} />

        <input
          type="text"
          placeholder="Pesquisar animais, eventos..."
        />
      </div>

      <div className="header-right">
        <button
          type="button"
          className="notification-button"
          onClick={() =>
            navigate("/lembretes")
          }
          aria-label="Abrir lembretes"
          title="Lembretes"
        >
          <Bell size={20} />

          {quantidadePendentes > 0 && (
            <span className="notification-dot">
              {quantidadePendentes > 99
                ? "99+"
                : quantidadePendentes}
            </span>
          )}
        </button>

        <div className="user">
          <UserCircle2 size={34} />

          <div className="user-info">
            <strong>Fernando</strong>

            <span>Administrador</span>
          </div>
        </div>
      </div>
    </header>
  );
}