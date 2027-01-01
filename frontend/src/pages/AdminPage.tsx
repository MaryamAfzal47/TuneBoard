import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../api/client";
import type { AdminUser, User } from "../api/types";
import { IconTile } from "../components/Icon";
import type { Kind } from "../components/Icon";
import { FilterSelect, SearchBox, useList } from "../components/lists";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  Field,
  FormActions,
  FormError,
  Loading,
  Modal,
  PageHeader,
  Pagination,
} from "../components/ui";
import { useForm } from "../components/useForm";
import { useAuth, useUser } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDate, formatNumber } from "../format";

const ROLES: [string, string][] = [
  ["user", "User"],
  ["admin", "Admin"],
];
const PLANS: [string, string][] = [
  ["free", "Free"],
  ["pro", "Pro"],
];
type Totals = Record<"users" | "datasets" | "experiments" | "runs", number>;
const TOTALS: [key: keyof Totals, label: string, kind: Kind][] = [
  ["users", "All accounts", "profile"],
  ["datasets", "All datasets", "dataset"],
  ["experiments", "All experiments", "experiment"],
  ["runs", "All configurations", "configuration"],
];

export function AdminPage() {
  const me = useUser();
  const list = useList<AdminUser>("/admin/users", ["q", "role", "plan"]);
  const totals = useQuery({
    queryKey: ["/admin/totals"],
    queryFn: () => api<Totals>("GET", "/admin/totals"),
  });
  const [editing, setEditing] = useState<AdminUser>();
  const { data, error, refetch } = list.query;

  return (
    <>
      <PageHeader title="Admin" kind="admin" />
      {totals.data && (
        <dl className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TOTALS.map(([key, label, kind]) => (
            <div key={key} className="card flex items-center gap-3 p-4">
              <IconTile kind={kind} />
              <div className="flex min-w-0 flex-col-reverse">
                <dt className="truncate text-sm text-ink-soft">{label}</dt>
                <dd className="font-display text-xl font-medium">
                  {formatNumber(totals.data[key])}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox
          label="Search name or email"
          value={list.filters.q}
          onChange={(value) => list.setFilter("q", value)}
        />
        <FilterSelect
          label="All roles"
          value={list.filters.role}
          onChange={(value) => list.setFilter("role", value)}
          options={ROLES}
        />
        <FilterSelect
          label="All plans"
          value={list.filters.plan}
          onChange={(value) => list.setFilter("plan", value)}
          options={PLANS}
        />
        {list.isFiltered && (
          <Button variant="quiet" onClick={list.clear}>
            Clear filters
          </Button>
        )}
      </div>
      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data ? (
        <Loading label="Loading accounts…" />
      ) : data.items.length === 0 ? (
        <EmptyState title="No accounts match" text="Try another word or clear the filters." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Plan</th>
                <th className="text-right">Datasets</th>
                <th className="text-right">Experiments</th>
                <th>Joined</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((user) => (
                <tr key={user.id}>
                  <td>
                    <p className="font-medium">
                      {user.name}
                      {user.id === me.id && " (you)"}
                    </p>
                    <p className="text-ink-soft">{user.email}</p>
                  </td>
                  <td>
                    <Badge value={user.role} />
                  </td>
                  <td>
                    <Badge value={user.plan.code} label={user.plan.name} />
                  </td>
                  <td className="text-right tabular-nums">{user.dataset_count}</td>
                  <td className="text-right tabular-nums">{user.experiment_count}</td>
                  <td className="whitespace-nowrap">{formatDate(user.created_at)}</td>
                  <td className="text-right">
                    <IconButton
                      icon="edit"
                      label={`Edit ${user.name}`}
                      onClick={() => setEditing(user)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.page_size}
          total={data.total}
          onChange={list.setPage}
        />
      )}
      {editing && <AccountForm user={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}

function AccountForm({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const me = useUser();
  const { setUser } = useAuth();
  const toast = useToast();
  const form = useForm({
    initial: { role: user.role as string, plan: user.plan.code as string },
    save: (values) => api<User>("PUT", `/admin/users/${user.id}`, values),
    onSaved(saved) {
      if (saved.id === me.id) setUser(saved);
      toast(`Saved the account of ${saved.name}.`);
      onClose();
    },
  });
  return (
    <Modal title={`Edit ${user.name}`} onClose={() => !form.busy && onClose()}>
      <form onSubmit={form.submit} className="space-y-4">
        <FormError error={form.error} />
        <Field
          label="Role"
          error={form.errors.role}
          hint="Admins can open this page and change accounts."
        >
          {(props) => (
            <select
              {...props}
              value={form.values.role}
              onChange={(e) => form.set({ role: e.target.value })}
            >
              {ROLES.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field
          label="Plan"
          error={form.errors.plan}
          hint="Free: 5 MB files and 6 configurations. Pro: 50 MB and 12."
        >
          {(props) => (
            <select
              {...props}
              value={form.values.plan}
              onChange={(e) => form.set({ plan: e.target.value })}
            >
              {PLANS.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <FormActions busy={form.busy && "Saving…"} save="Save account" onCancel={onClose} />
      </form>
    </Modal>
  );
}
