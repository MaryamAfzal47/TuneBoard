import { Link, useLocation } from "react-router-dom";
import { api } from "../api/client";
import type { User } from "../api/types";
import { AuthCard } from "../components/AuthCard";
import { Button, Field, FormError } from "../components/ui";
import { required, useForm } from "../components/useForm";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { start } = useAuth();
  const form = useForm({
    initial: { email: "", password: "" },
    check: (values) => required(values, { email: "Email", password: "Password" }),
    save: (values) => api<{ token: string; user: User }>("POST", "/auth/login", values),
    onSaved: start,
  });

  return (
    <AuthCard title="Log in">
      <form onSubmit={form.submit} noValidate className="space-y-4">
        <FormError error={form.error} />
        <Field label="Email" error={form.errors.email}>
          {(props) => (
            <input
              {...props}
              type="email"
              autoComplete="email"
              value={form.values.email}
              onChange={(e) => form.set({ email: e.target.value })}
            />
          )}
        </Field>
        <Field label="Password" error={form.errors.password}>
          {(props) => (
            <input
              {...props}
              type="password"
              autoComplete="current-password"
              value={form.values.password}
              onChange={(e) => form.set({ password: e.target.value })}
            />
          )}
        </Field>
        <Button type="submit" className="w-full" busy={form.busy && "Logging in…"}>
          Log in
        </Button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">
        New here?{" "}
        <Link to="/register" state={useLocation().state} className="text-link">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
