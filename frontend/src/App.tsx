import { Navigate, useRoutes } from "react-router-dom";
import { GuestOnly, RequireAuth } from "./components/Guards";
import { Layout, NAV } from "./components/Layout";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProfilePage } from "./pages/ProfilePage";
import { RegisterPage } from "./pages/RegisterPage";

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
            { path: "/profile", element: <ProfilePage /> },
            { path: "*", element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ]);
}
