import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth, useUser } from "../context/AuthContext";
import { EmptyState, ErrorState, Loading } from "./ui";

export function RequireAuth() {
  const { status, retry } = useAuth();
  const location = useLocation();
  if (status === "checking") return <Loading label="Opening your workspace…" />;
  if (status === "error") {
    return (
      <div className="mx-auto max-w-md p-6">
        <ErrorState error={new Error("Cannot reach the server.")} onRetry={retry} />
      </div>
    );
  }
  if (status === "out") {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
}

/** Login and register send people who are already logged in to their workspace. */
export function GuestOnly() {
  const { status } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from;
  if (status === "checking") return <Loading label="Opening your workspace…" />;
  return status === "in" ? <Navigate to={from ?? "/"} replace /> : <Outlet />;
}

export function RequireAdmin() {
  return useUser().role === "admin" ? (
    <Outlet />
  ) : (
    <EmptyState title="Admins only" text="Your account does not have access to this page." />
  );
}
