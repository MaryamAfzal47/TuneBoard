import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Activity, Count, Summary } from "../api/types";
import { Fader } from "../components/Fader";
import { Icon, IconTile } from "../components/Icon";
import type { Kind } from "../components/Icon";
import { ErrorState, Loading, PageHeader, usePageTitle } from "../components/ui";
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

  const name = user.name.split(" ")[0];
  usePageTitle("Dashboard");

  if (error) {
    return (
      <>
        <PageHeader title={`Welcome, ${name}`} />
        <ErrorState
          error={error}
          onRetry={() => {
            summary.refetch();
            activity.refetch();
          }}
        />
      </>
    );
  }
  if (!summary.data || !activity.data) return <Loading label="Counting your records…" />;
  const totals = summary.data;

  return (
    <>
      <Hero name={name} totals={totals} />
      <div className="mb-3 grid gap-3 sm:grid-cols-3">
        <Stat
          to="/datasets"
          kind="dataset"
          label="Datasets"
          value={totals.datasets}
          note={`${formatNumber(totals.rows_stored)} rows, ${formatBytes(totals.bytes_stored)}`}
        />
        <Stat
          to="/experiments"
          kind="experiment"
          label="Experiments"
          value={totals.experiments}
          note={`${totals.experiments_ready} ready to train`}
        />
        <Stat
          to="/configurations"
          kind="configuration"
          label="Configurations"
          value={totals.runs}
          note={`${totals.runs_ready} ready to train`}
        />
      </div>
      <div className="grid gap-3">
        <StatusCard counts={totals.experiments_by_status} />
        <section className="card p-6">
          <h2 className="card-title mb-3">Recent activity</h2>
          <ul className="gap-x-10 xl:columns-2">
            {activity.data.map((item) => (
              <li key={item.id} className="flex break-inside-avoid items-center gap-3 py-2">
                <IconTile kind={kindOf(item.action)} />
                <span className="min-w-0 flex-1 wrap-anywhere">
                  {ACTIONS[item.action] ?? item.action}{" "}
                  {item.details.name && (
                    <strong className="font-semibold">{item.details.name}</strong>
                  )}
                </span>
                <time dateTime={item.created_at} className="shrink-0 text-sm text-ink-soft">
                  {formatDateTime(item.created_at)}
                </time>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

function kindOf(action: string): Kind {
  if (action.startsWith("dataset.")) return "dataset";
  if (action.startsWith("experiment.")) return "experiment";
  if (action.startsWith("run.")) return "configuration";
  return "profile";
}

/** The greeting, with one fader per algorithm set to how many configurations use it. */
function Hero({ name, totals }: { name: string; totals: Summary }) {
  const counts = totals.runs_by_algorithm;
  const max = Math.max(1, ...counts.map((item) => item.count));
  const next = totals.datasets
    ? { to: "/experiments", label: "Go to experiments" }
    : { to: "/datasets", label: "Go to datasets" };
  return (
    <section className="mb-3 grid gap-8 rounded-3xl bg-brand p-6 text-white md:p-9 xl:grid-cols-[1fr_1.15fr]">
      <div className="flex flex-col items-start justify-between gap-8">
        <h1 className="font-display text-4xl leading-tight font-medium tracking-tight wrap-anywhere md:text-5xl">
          Welcome, {name}
        </h1>
        <div>
          <p className="mb-5 max-w-sm text-lg text-white/90">
            {totals.runs > 0
              ? `${totals.runs_ready} of your ${totals.runs} configurations ${totals.runs_ready === 1 ? "is" : "are"} ready to train.`
              : totals.datasets > 0
                ? "Plan an experiment, then add the algorithms you want to try."
                : "Upload a CSV file to start your first experiment."}
          </p>
          <Link
            to={next.to}
            className="inline-flex items-center gap-2 rounded-full bg-amber px-5 py-3 text-sm font-semibold text-ink transition hover:bg-white focus-visible:outline-white"
          >
            {next.label}
            <Icon name="forward" className="size-4" />
          </Link>
        </div>
      </div>
      <div className="min-w-0 rounded-2xl bg-brand-deep px-1 pt-5 pb-3 sm:px-5">
        <h2 className="card-title px-2">Configurations by algorithm</h2>
        <ul className="mt-5 grid grid-cols-5">
          {counts.map((item) => (
            <li key={item.key} className="min-w-0">
              <Link
                to={`/configurations?algorithm=${item.key}`}
                className="flex h-full flex-col items-center rounded-xl py-2 text-center transition-colors hover:bg-white/10 focus-visible:outline-white sm:px-1"
              >
                <span className="mb-5 text-xl font-semibold">{item.count}</span>
                <Fader level={item.count / max} />
                <span className="mt-5 w-full text-[0.6875rem] leading-snug text-white/90 wrap-break-word sm:text-sm">
                  {item.label}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const STAT = { dataset: "bg-pink", experiment: "bg-amber", configuration: "bg-sky" };

function Stat({
  to,
  kind,
  label,
  value,
  note,
}: {
  to: string;
  kind: keyof typeof STAT;
  label: string;
  value: number;
  note: string;
}) {
  return (
    <Link
      to={to}
      className={`block rounded-3xl p-6 transition duration-200 hover:-translate-y-1 hover:shadow-lift ${STAT[kind]}`}
    >
      <span className="flex items-center justify-between font-semibold">
        {label}
        <Icon name={kind} className="size-6" />
      </span>
      <span className="mt-5 mb-1 block font-display text-5xl font-medium tracking-tight">
        {formatNumber(value)}
      </span>
      <span className="block">{note}</span>
    </Link>
  );
}

const STATUS_COLOR: Record<string, string> = {
  draft: "bg-status-draft",
  ready: "bg-brand",
  archived: "bg-status-archived",
};

/** One bar split by status. Each row below names a part and opens the matching list. */
function StatusCard({ counts }: { counts: Count[] }) {
  return (
    <section className="card p-6">
      <h2 className="card-title mb-5">Experiments by status</h2>
      <div aria-hidden="true" className="mb-4 flex h-5 gap-0.5 overflow-hidden rounded-md bg-paper">
        {counts
          .filter((item) => item.count > 0)
          .map((item) => (
            <span
              key={item.key}
              title={`${item.label}: ${item.count}`}
              className={STATUS_COLOR[item.key]}
              style={{ flexGrow: item.count }}
            />
          ))}
      </div>
      <ul className="grid sm:grid-cols-3 sm:gap-x-8">
        {counts.map((item) => (
          <li key={item.key}>
            <Link
              to={`/experiments?status=${item.key}`}
              className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-paper"
            >
              <span aria-hidden="true" className={`size-3 rounded ${STATUS_COLOR[item.key]}`} />
              <span className="flex-1">{item.label}</span>
              <span className="font-semibold tabular-nums">{item.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
