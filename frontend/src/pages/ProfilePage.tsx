import type { ReactNode } from "react";
import { api } from "../api/client";
import type { User } from "../api/types";
import { Badge, Button, Field, FormError, PageHeader } from "../components/ui";
import { required, useForm } from "../components/useForm";
import { useAuth, useUser } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDate } from "../format";

export function ProfilePage() {
  const user = useUser();
  return (
    <>
      <PageHeader title="Profile" />
      <div className="grid gap-5 lg:grid-cols-2">
        <DetailsForm />
        <Section title="Account">
          <dl className="space-y-3 text-sm">
            <Row label="Role">
              <Badge value={user.role} />
            </Row>
            <Row label="Plan">
              <Badge value={user.plan.code} label={user.plan.name} />
            </Row>
            <Row label="Largest CSV file">{user.plan.max_dataset_mb} MB</Row>
            <Row label="Configurations per experiment">{user.plan.max_configs}</Row>
            <Row label="Member since">{formatDate(user.created_at)}</Row>
          </dl>
        </Section>
        <PasswordForm />
        <SettingsForm />
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card p-5">
      <h2 className="mb-4 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

function DetailsForm() {
  const user = useUser();
  const { setUser } = useAuth();
  const toast = useToast();
  const form = useForm({
    initial: { name: user.name, email: user.email },
    check: (values) => required(values, { name: "Name", email: "Email" }),
    save: (values) => api<User>("PUT", "/users/me", values),
    onSaved: (saved) => {
      setUser(saved);
      form.reset({ name: saved.name, email: saved.email });
      toast("Profile saved.");
    },
  });
  return (
    <Section title="Your details">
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
        <Button type="submit" busy={form.busy && "Saving…"}>
          Save details
        </Button>
      </form>
    </Section>
  );
}

function PasswordForm() {
  const { start } = useAuth();
  const toast = useToast();
  const empty = { current_password: "", new_password: "" };
  const form = useForm({
    initial: empty,
    check: (values) =>
      required(values, { current_password: "Current password", new_password: "New password" }),
    save: (values) => api<{ token: string; user: User }>("PUT", "/auth/password", values),
    onSaved: (session) => {
      start(session);
      form.reset(empty);
      toast("Password changed. Other devices have been logged out.");
    },
  });
  return (
    <Section title="Change password">
      <form onSubmit={form.submit} noValidate className="space-y-4">
        <FormError error={form.error} />
        <Field label="Current password" error={form.errors.current_password}>
          {(props) => (
            <input
              {...props}
              type="password"
              autoComplete="current-password"
              value={form.values.current_password}
              onChange={(e) => form.set({ current_password: e.target.value })}
            />
          )}
        </Field>
        <Field
          label="New password"
          error={form.errors.new_password}
          hint="At least 8 characters, with a letter and a number."
        >
          {(props) => (
            <input
              {...props}
              type="password"
              autoComplete="new-password"
              value={form.values.new_password}
              onChange={(e) => form.set({ new_password: e.target.value })}
            />
          )}
        </Field>
        <Button type="submit" busy={form.busy && "Changing…"}>
          Change password
        </Button>
      </form>
    </Section>
  );
}

function SettingsForm() {
  const user = useUser();
  const { setUser } = useAuth();
  const toast = useToast();
  const form = useForm({
    initial: { default_test_size: user.settings.default_test_size ?? 0.2 },
    save: (values) => api<User>("PUT", "/users/me/settings", values),
    onSaved: (saved) => {
      setUser(saved);
      toast("Settings saved.");
    },
  });
  const percent = Math.round(form.values.default_test_size * 100);
  return (
    <Section title="Settings">
      <form onSubmit={form.submit} className="space-y-4">
        <FormError error={form.error} />
        <Field
          label={`Default test set: ${percent}%`}
          error={form.errors.default_test_size}
          hint="New experiments start with this share of rows kept aside for testing."
        >
          {(props) => (
            <input
              {...props}
              className="w-full accent-brand"
              type="range"
              min={10}
              max={50}
              step={5}
              value={percent}
              onChange={(e) => form.set({ default_test_size: Number(e.target.value) / 100 })}
            />
          )}
        </Field>
        <Button type="submit" busy={form.busy && "Saving…"}>
          Save settings
        </Button>
      </form>
    </Section>
  );
}
