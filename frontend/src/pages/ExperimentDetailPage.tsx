import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Experiment } from "../api/types";
import { ExperimentForm } from "../components/ExperimentForm";
import { DeleteDialog } from "../components/lists";
import { Badge, Button, ErrorState, Loading, PageHeader } from "../components/ui";
import { capitalize, formatDate } from "../format";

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

      {editing && <ExperimentForm experiment={data} onClose={() => setEditing(false)} />}
      {deleting && (
        <DeleteDialog
          path={path}
          name={data.name}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate("/experiments", { replace: true })}
        />
      )}
    </>
  );
}
