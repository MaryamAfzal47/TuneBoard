import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Dataset } from "../api/types";
import { DatasetForm } from "../components/DatasetForm";
import { Icon } from "../components/Icon";
import { DeleteDialog } from "../components/lists";
import { Badge, Button, ErrorState, Loading, PageHeader } from "../components/ui";
import { formatBytes, formatDate, formatNumber } from "../format";
import { datasetWarning } from "./DatasetsPage";

interface Preview {
  columns: string[];
  rows: (string | null)[][];
}

export function DatasetDetailPage() {
  const path = `/datasets/${useParams().id}`;
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const dataset = useQuery({ queryKey: [path], queryFn: () => api<Dataset>("GET", path) });
  const preview = useQuery({
    queryKey: [path, "preview"],
    queryFn: () => api<Preview>("GET", `${path}/preview`),
    enabled: dataset.isSuccess,
  });

  const back = (
    <Link
      to="/datasets"
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-semibold text-ink-soft hover:text-brand"
    >
      <Icon name="back" className="size-4" />
      Back to datasets
    </Link>
  );
  if (dataset.error)
    return (
      <>
        {back}
        <div className="mt-4">
          <ErrorState error={dataset.error} onRetry={dataset.refetch} />
        </div>
      </>
    );
  if (!dataset.data) return <Loading label="Loading dataset…" />;
  const data = dataset.data;

  return (
    <>
      <div className="mb-2">{back}</div>
      <PageHeader title={data.name} kind="dataset">
        <Link
          to={`/experiments?dataset_id=${data.id}`}
          className="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold hover:border-ink-soft/60"
        >
          Experiments ({data.experiment_count})
        </Link>
        <Button variant="secondary" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <Button variant="secondaryDanger" onClick={() => setDeleting(true)}>
          Delete
        </Button>
      </PageHeader>
      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-ink-soft">
        <Badge value={data.category} />
        <span>{formatNumber(data.row_count)} rows</span>
        <span>{data.column_count} columns</span>
        <span>{formatNumber(data.missing_total)} missing values</span>
        <span>{formatBytes(data.size_bytes)}</span>
        <span>Added {formatDate(data.created_at)}</span>
      </div>
      {data.description && <p className="mb-7 max-w-2xl px-1 wrap-anywhere">{data.description}</p>}

      <h2 className="card-title mb-3 px-1">Columns</h2>
      <div className="table-wrap mb-8">
        <table>
          <thead>
            <tr>
              <th>Column</th>
              <th>Type</th>
              <th className="text-right">Different values</th>
              <th className="text-right">Missing</th>
            </tr>
          </thead>
          <tbody>
            {data.columns.map((column) => (
              <tr key={column.name}>
                <td className="font-mono">{column.name}</td>
                <td>{column.type === "number" ? "Number" : "Text"}</td>
                <td className="text-right tabular-nums">{formatNumber(column.unique)}</td>
                <td className="text-right tabular-nums">
                  {column.missing === 0
                    ? "0"
                    : `${formatNumber(column.missing)} (${((column.missing / data.row_count) * 100).toFixed(1)}%)`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="card-title mb-3 px-1">First {preview.data?.rows.length ?? 20} rows</h2>
      {preview.error ? (
        <ErrorState error={preview.error} onRetry={preview.refetch} />
      ) : !preview.data ? (
        <Loading label="Reading the file…" />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {preview.data.columns.map((name) => (
                  <th key={name}>{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.data.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, position) => (
                    <td key={position} className="whitespace-nowrap">
                      {cell ?? (
                        <span className="rounded-md bg-amber-soft px-2 py-0.5 text-amber-ink">
                          missing
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <DatasetForm dataset={data} onClose={() => setEditing(false)} />}
      {deleting && (
        <DeleteDialog
          path={path}
          name={data.name}
          warning={datasetWarning(data)}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate("/datasets", { replace: true })}
        />
      )}
    </>
  );
}
