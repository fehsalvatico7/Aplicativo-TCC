import { useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import Header from "./Header";

import "../styles/layout.css";

export default function Layout() {

  const [sidebarOpen, setSidebarOpen] = useState(false);

  function toggleSidebar() {
    setSidebarOpen((old) => !old);
  }

  return (

    <div className="layout">

      <Sidebar open={sidebarOpen} />

      <div
        className={
          sidebarOpen
            ? "layout-main sidebar-open"
            : "layout-main"
        }
      >

        <Header
          toggleSidebar={toggleSidebar}
        />

        <main className="layout-content">

          <Outlet />

        </main>

      </div>

    </div>

  );

}