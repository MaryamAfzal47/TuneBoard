import { Link, useLocation } from "react-router-dom";
import { api } from "../api/client";
import type { User } from "../api/types";
import { AuthCard } from "../components/AuthCard";
import { Button, Field, FormError } from "../components/ui";
import { required, useForm } from "../components/useForm";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
  const { start } = useAuth();
  const form = useForm({
    initial: { name: "", email: "", password: "" },
    check: (values) => required(values, { name: "Name", email: "Email", password: "Password" }),
    save: (values) => api<{ token: string; user: User }>("POST", "/auth/register", values),
    onSaved: start,
  });

  return (
    <AuthCard title="Create an account">
      <form onSubmit={form.submit} noValidate className="space-y-4">
        <FormError error={form.error} />
        <Field label="Name" error={form.errors.name}>
          {(props) => (
            <input
              {...props}
              autoComplete="name"
              value={form.values.name}
              onChange={(e) => form.set({ name: e.target.value })}
            />
          )}
        </Field>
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
        <Field
          label="Password"
          error={form.errors.password}
          hint="At least 8 characters, with a letter and a number."
        >
          {(props) => (
            <input
              {...props}
              type="password"
              autoComplete="new-password"
              value={form.values.password}
              onChange={(e) => form.set({ password: e.target.value })}
            />
          )}
        </Field>
        <Button type="submit" className="w-full" busy={form.busy && "Creating account…"}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">
        Already have an account?{" "}
        <Link to="/login" state={useLocation().state} className="text-link">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
