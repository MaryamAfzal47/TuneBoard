import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Activity, Count, Summary } from "../api/types";
import { ErrorState, Loading, PageHeader } from "../components/ui";
import { useUser } from "../context/AuthContext";
import { formatBytes, formatDateTime, formatNumber } from "../format";

const ACTIONS: Record<string, string> = {
  "account.created": "Created your account",
  "password.changed": "Changed your password",
  "profile.updated": "Updated your profile",
  "dataset.created": "Uploaded dataset",
  "dataset.updated": "Edited dataset",
  "dataset.deleted": "Deleted dataset",
  "experiment.created": "Added experiment",
  "experiment.updated": "Edited experiment",
  "experiment.deleted": "Deleted experiment",
  "run.created": "Added configuration",
  "run.updated": "Edited configuration",
  "run.deleted": "Deleted configuration",
  "user.updated": "Changed the account of",
};

export function DashboardPage() {
  const user = useUser();
  const summary = useQuery({
    queryKey: ["/dashboard/summary"],
    queryFn: () => api<Summary>("GET", "/dashboard/summary"),
  });
  const activity = useQuery({
    queryKey: ["/dashboard/activity"],
    queryFn: () => api<Activity[]>("GET", "/dashboard/activity"),
  });
  const error = summary.error ?? activity.error;

  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(" ")[0]}`} />
      {error ? (
        <ErrorState
          error={error}
          onRetry={() => {
            summary.refetch();
            activity.refetch();
          }}
        />
      ) : !summary.data || !activity.data ? (
        <Loading label="Counting your records…" />
      ) : (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <Stat
              to="/datasets"
              label="Datasets"
              value={summary.data.datasets}
              note={`${formatNumber(summary.data.rows_stored)} rows, ${formatBytes(summary.data.bytes_stored)}`}
            />
            <Stat
              to="/experiments"
              label="Experiments"
              value={summary.data.experiments}
              note={`${summary.data.experiments_ready} ready to train`}
            />
            <Stat
              to="/configurations"
              label="Configurations"
              value={summary.data.runs}
              note={`${summary.data.runs_ready} ready to train`}
            />
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="card p-5 lg:row-span-2">
              <h2 className="mb-2 font-semibold">Recent activity</h2>
              <ul className="divide-y divide-line text-sm">
                {activity.data.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4 py-2.5">
                    <span className="min-w-0 wrap-anywhere">
                      {ACTIONS[item.action] ?? item.action}{" "}
                      {item.details.name && (
                        <strong className="font-medium">{item.details.name}</strong>
                      )}
                    </span>
                    <time dateTime={item.created_at} className="shrink-0 text-ink-soft">
                      {formatDateTime(item.created_at)}
                    </time>
                  </li>
                ))}
              </ul>
            </section>
            <Bars
              title="Configurations by algorithm"
              counts={summary.data.runs_by_algorithm}
              link={(key) => `/configurations?algorithm=${key}`}
            />
            <Bars
              title="Experiments by status"
              counts={summary.data.experiments_by_status}
              link={(key) => `/experiments?status=${key}`}
            />
          </div>
        </>
      )}
    </>
  );
}

function Stat({
  to,
  label,
  value,
  note,
}: {
  to: string;
  label: string;
  value: number;
  note: string;
}) {
  return (
    <Link to={to} className="card block p-5 hover:border-ink-soft">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="my-1 text-4xl font-semibold tracking-tight">{formatNumber(value)}</p>
      <p className="text-sm text-ink-soft">{note}</p>
    </Link>
  );
}

/** One bar per row, each labelled with its own count. A row opens the matching list. */
function Bars({
  title,
  counts,
  link,
}: {
  title: string;
  counts: Count[];
  link: (key: string) => string;
}) {
  const max = Math.max(1, ...counts.map((item) => item.count));
  return (
    <section className="card p-5">
      <h2 className="mb-3 font-semibold">{title}</h2>
      <ul className="text-sm">
        {counts.map((item) => (
          <li key={item.key}>
            <Link
              to={link(item.key)}
              className="group grid grid-cols-[10rem_1fr_2rem] items-center gap-3 rounded py-1.5 hover:bg-paper"
            >
              <span>{item.label}</span>
              <span className="h-3">
                <span
                  className="block h-full rounded-r bg-brand group-hover:bg-ink"
                  style={{ width: `${(item.count / max) * 100}%` }}
                />
              </span>
              <span className="text-right tabular-nums">{item.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
