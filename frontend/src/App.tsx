import { Navigate, useRoutes } from "react-router-dom";
import { GuestOnly, RequireAdmin, RequireAuth } from "./components/Guards";
import { Layout, NAV } from "./components/Layout";
import { AdminPage } from "./pages/AdminPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DatasetDetailPage } from "./pages/DatasetDetailPage";
import { DatasetsPage } from "./pages/DatasetsPage";
import { ExperimentDetailPage } from "./pages/ExperimentDetailPage";
import { ExperimentsPage } from "./pages/ExperimentsPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProfilePage } from "./pages/ProfilePage";
import { RegisterPage } from "./pages/RegisterPage";
import { RunsPage } from "./pages/RunsPage";

export function App() {
  return useRoutes([
    {
      element: <GuestOnly />,
      children: [
        { path: "/login", element: <LoginPage /> },
        { path: "/register", element: <RegisterPage /> },
      ],
    },
    {
      // Everything in here is private.
      element: <RequireAuth />,
      children: [
        {
          element: <Layout />,
          children: [
            { index: true, element: <Navigate to={NAV[0].to} replace /> },
            { path: "/dashboard", element: <DashboardPage /> },
            { path: "/datasets", element: <DatasetsPage /> },
            { path: "/datasets/:id", element: <DatasetDetailPage /> },
            { path: "/experiments", element: <ExperimentsPage /> },
            { path: "/experiments/:id", element: <ExperimentDetailPage /> },
            { path: "/configurations", element: <RunsPage /> },
            { path: "/profile", element: <ProfilePage /> },
            { element: <RequireAdmin />, children: [{ path: "/admin", element: <AdminPage /> }] },
            { path: "*", element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ]);
}
