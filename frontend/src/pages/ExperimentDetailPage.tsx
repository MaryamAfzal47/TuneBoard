import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Experiment, Page, Run } from "../api/types";
import { ExperimentForm } from "../components/ExperimentForm";
import { DeleteDialog } from "../components/lists";
import { RunForm } from "../components/RunForm";
import { RunTable } from "../components/RunTable";
import { Badge, Button, EmptyState, ErrorState, Loading, PageHeader } from "../components/ui";
import { useUser } from "../context/AuthContext";
import { capitalize, formatDate } from "../format";
import { experimentWarning } from "./ExperimentsPage";

export function ExperimentDetailPage() {
  const path = `/experiments/${useParams().id}`;
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { data, error, refetch } = useQuery({
    queryKey: [path],
    queryFn: () => api<Experiment>("GET", path),
  });

  const back = (
    <Link to="/experiments" className="text-link text-sm">
      Back to experiments
    </Link>
  );
  if (error)
    return (
      <>
        {back}
        <div className="mt-4">
          <ErrorState error={error} onRetry={refetch} />
        </div>
      </>
    );
  if (!data) return <Loading label="Loading experiment…" />;

  const facts = [
    [
      "Dataset",
      <Link key="d" to={`/datasets/${data.dataset.id}`} className="text-link">
        {data.dataset.name}
      </Link>,
    ],
    ["Task", capitalize(data.task_type)],
    [
      "Predicts",
      <span key="t" className="font-mono">
        {data.target_column}
      </span>,
    ],
    ["Test set", `${Math.round(data.test_size * 100)}% of rows`],
    ["Added", formatDate(data.created_at)],
  ] as const;

  return (
    <>
      <div className="mb-2">{back}</div>
      <PageHeader title={data.name}>
        <Button variant="secondary" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <Button variant="danger" onClick={() => setDeleting(true)}>
          Delete
        </Button>
      </PageHeader>
      <dl className="card mb-6 grid grid-cols-2 gap-x-6 gap-y-4 p-5 text-sm md:grid-cols-3">
        <div>
          <dt className="mb-1 text-ink-soft">Status</dt>
          <dd>
            <Badge value={data.status} />
          </dd>
        </div>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="mb-1 text-ink-soft">{label}</dt>
            <dd className="font-medium wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      {data.notes && (
        <p className="mb-6 max-w-2xl whitespace-pre-line wrap-anywhere">{data.notes}</p>
      )}
      <Configurations experiment={data} />

      {editing && <ExperimentForm experiment={data} onClose={() => setEditing(false)} />}
      {deleting && (
        <DeleteDialog
          path={path}
          name={data.name}
          warning={experimentWarning(data)}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate("/experiments", { replace: true })}
        />
      )}
    </>
  );
}

function Configurations({ experiment }: { experiment: Experiment }) {
  const { plan } = useUser();
  const [adding, setAdding] = useState(false);
  const path = `/runs?experiment_id=${experiment.id}&page_size=100`;
  const { data, error, refetch } = useQuery({
    queryKey: [path],
    queryFn: () => api<Page<Run>>("GET", path),
  });
  const full = !!data && data.total >= plan.max_configs;

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">
          Configurations{" "}
          {data && (
            <span className="font-normal text-ink-soft">
              ({data.total} of {plan.max_configs} on the {plan.name} plan)
            </span>
          )}
        </h2>
        <Button onClick={() => setAdding(true)} disabled={!data || full}>
          Add configuration
        </Button>
      </div>
      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data ? (
        <Loading label="Loading configurations…" />
      ) : data.items.length === 0 ? (
        <EmptyState
          title="No configurations yet"
          text="Add an algorithm with its settings. Each one becomes a training run."
        />
      ) : (
        <RunTable runs={data.items} />
      )}
      {adding && <RunForm experiment={experiment} onClose={() => setAdding(false)} />}
    </section>
  );
}
