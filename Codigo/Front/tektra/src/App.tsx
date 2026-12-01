import "./App.css";
import { lazy, Suspense } from "react";
import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { AppLayout } from "./layouts/AppLayout";
import { AuthProvider } from "./contexts/AuthContext";
import { RequireScreenAccess } from "./components/RequireScreenAccess";

import { CircularProgress, Box } from "@mui/material";


const Login = lazy(() =>
  import("./pages/Login").then((m) => ({
    default: m.Login,
  }))
);

const Dashboard = lazy(() =>
  import("./pages/Dashboard").then((m) => ({
    default: m.Dashboard,
  }))
);

const Chat = lazy(() =>
  import("./pages/Chat").then((m) => ({
    default: m.Chat,
  }))
);

const EmBreve = lazy(() =>
  import("./pages/EmBreve").then((m) => ({
    default: m.EmBreve,
  }))
);

const InstaladoresPage = lazy(() =>
  import("./pages/InstaladoresPage").then((m) => ({
    default: m.InstaladoresPage,
  }))
);

const InstaladorDetalhesPage = lazy(() =>
  import("./pages/InstaladorDetalhesPage").then((m) => ({
    default: m.InstaladorDetalhesPage,
  }))
);

const AccessoriesPage = lazy(() =>
  import("./pages/AccessoriesPage").then((m) => ({
    default: m.AccessoriesPage,
  }))
);

const EquipmentManagementPage = lazy(() =>
  import("./pages/EquipmentManagementPage").then((m) => ({
    default: m.EquipmentManagementPage,
  }))
);

const UsersPage = lazy(() =>
  import("./pages/UsersPage").then((m) => ({
    default: m.UsersPage,
  }))
);

const RastreadoresPage = lazy(() =>
  import("./pages/RastreadoresPage").then((m) => ({
    default: m.RastreadoresPage,
  }))
);

const MovimentacoesPage = lazy(() =>
  import("./pages/MovimentacoesPage").then((m) => ({
    default: m.MovimentacoesPage,
  }))
);

const ClientesPage = lazy(() =>
  import("./pages/ClientesPage").then((m) => ({
    default: m.ClientesPage,
  }))
);

const NovaMovimentacaoPage = lazy(() =>
  import("./pages/NovaMovimentacaoPage").then((m) => ({
    default: m.NovaMovimentacaoPage,
  }))
);

const RastreadorDetalhesPage = lazy(() =>
  import("./pages/RastreadorDetalhesPage").then((m) => ({
    default: m.RastreadorDetalhesPage,
  }))
);

const ClienteDetalhesPage = lazy(() =>
  import("./pages/ClienteDetalhesPage").then((m) => ({
    default: m.ClienteDetalhesPage,
  }))
);

const AlertasPage = lazy(() =>
  import("./pages/AlertasPage").then((m) => ({
    default: m.AlertasPage,
  }))
);

const OcorrenciasPage = lazy(() =>
  import("./pages/Ocorrencias").then((m) => ({
    default: m.OcorrenciasPage,
  }))
);

const AgendamentosPage = lazy(() =>
  import("./pages/AgendamentosPage").then((m) => ({
    default: m.AgendamentosPage,
  }))
);

const CorreiosPacotesPage = lazy(() =>
  import("./pages/CorreiosPacotesPage").then((m) => ({
    default: m.CorreiosPacotesPage,
  }))
);

const AcessoNegadoPage = lazy(() =>
  import("./pages/AcessoNegadoPage").then((m) => ({
    default: m.AcessoNegadoPage,
  }))
);

function Loading() {
  return (
    <Box
      display="flex"
      justifyContent="center"
      alignItems="center"
      height="100vh"
    >
      <CircularProgress />
    </Box>
  );
}

function isAuthenticated() {
  return Boolean(localStorage.getItem("token"));
}

function RequireAuth() {
  const location = useLocation();

  if (!isAuthenticated()) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
}


function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route element={<RequireAuth />}>
          <Route element={<AuthProvider />}>
            <Route element={<AppLayout />}>
              <Route element={<RequireScreenAccess />}>
                <Route
                  path="/acesso-negado"
                  element={<AcessoNegadoPage />}
                />

                <Route
                  path="/dashboard"
                  element={<Dashboard />}
                />

                <Route
                  path="/home"
                  element={<Navigate to="/dashboard" replace />}
                />

                <Route
                  path="/chat"
                  element={<Chat />}
                />

                <Route
                  path="/correios/pacotes"
                  element={<CorreiosPacotesPage />}
                />

                <Route
                  path="/equipamentos/estoque/tipos-acessorio"
                  element={
                    <Navigate
                      to="/equipamentos/gerenciar"
                      replace
                    />
                  }
                />

                <Route
                  path="/equipamentos/estoque/rastreadores"
                  element={<RastreadoresPage />}
                />

                <Route
                  path="/equipamentos/estoque/rastreadores/:id"
                  element={<RastreadorDetalhesPage />}
                />

                <Route
                  path="/equipamentos/estoque/acessorios"
                  element={<AccessoriesPage />}
                />

                <Route
                  path="/equipamentos/gerenciar"
                  element={<EquipmentManagementPage />}
                />

                <Route
                  path="/agendamentos"
                  element={<AgendamentosPage />}
                />

                <Route
                  path="/movimentacoes"
                  element={<MovimentacoesPage />}
                />

                <Route
                  path="/movimentacoes/nova"
                  element={<NovaMovimentacaoPage />}
                />

                <Route
                  path="/movimentacoes/:id/editar"
                  element={<NovaMovimentacaoPage />}
                />

                <Route
                  path="/monitoramento"
                  element={<EmBreve />}
                />

                <Route
                  path="/ocorrencias"
                  element={<OcorrenciasPage />}
                />

                <Route
                  path="/instaladores"
                  element={<InstaladoresPage />}
                />

                <Route
                  path="/instaladores/:id"
                  element={<InstaladorDetalhesPage />}
                />

                <Route
                  path="/usuarios"
                  element={<UsersPage />}
                />

                <Route
                  path="/alertas"
                  element={<AlertasPage />}
                />

                <Route
                  path="/clientes"
                  element={<ClientesPage />}
                />

                <Route
                  path="/clientes/:clienteId"
                  element={<ClienteDetalhesPage />}
                />
              </Route>
            </Route>
          </Route>
        </Route>

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </Suspense>
  );
}

export default App;