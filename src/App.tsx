import { BrowserRouter, Routes, Route } from "react-router-dom";

import Layout from "./components/Layout";

import Home from "./pages/Home";
import Animals from "./pages/Animals";
import AnimalsRegister from "./pages/AnimalsRegister";
import AnimalDetails from "./pages/AnimalDetails";
import Events from "./pages/Events";
import Lembretes from "./pages/Lembretes";
import EventsList from "./pages/EventsList";
import EmDesenvolvimento from "./pages/EmDesenvolvimento";
import Reports from "./pages/Reports";

function App() {
  return (
    <BrowserRouter>

      <Routes>

        {/* Layout principal */}
        <Route element={<Layout />}>

          <Route
            path="/"
            element={<Home />}
          />

          <Route
            path="/animals"
            element={<Animals />}
          />

          <Route
            path="/animals/register"
            element={<AnimalsRegister />}
          />

          <Route
            path="/animals/:id"
            element={<AnimalDetails />}
          />

          <Route
            path="/events"
            element={<Events />}
          />

          <Route
            path="/lembretes"
            element={<Lembretes />}
          />

          <Route
          path="/eventos"
          element={<EventsList />}
/>

          <Route
            path="/relatorios"
            element={<Reports />}
          />

          <Route
            path="/configuracoes"
            element={<EmDesenvolvimento titulo="Configurações" />}
          />

          <Route
            path="*"
            element={<EmDesenvolvimento />}
          />

        </Route>

      </Routes>

    </BrowserRouter>
  );
}

export default App;