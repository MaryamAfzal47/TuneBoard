import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Dataset, Experiment, Page } from "../api/types";
import { ExperimentForm, STATUSES, TASKS } from "../components/ExperimentForm";
import { DeleteDialog, FilterSelect, SearchBox, useList } from "../components/lists";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Loading,
  PageHeader,
  Pagination,
} from "../components/ui";
import { formatDate } from "../format";

export function experimentWarning(experiment: Experiment): string | undefined {
  const count = experiment.run_count;
  if (count === 0) return undefined;
  return `Its ${count === 1 ? "configuration is" : `${count} configurations are`} deleted too.`;
}

export function ExperimentsPage() {
  const list = useList<Experiment>("/experiments", [
    "q",
    "dataset_id",
    "task_type",
    "status",
    "date_from",
    "date_to",
  ]);
  const datasetsPath = "/datasets?sort=name&page_size=100";
  const datasets = useQuery({
    queryKey: [datasetsPath],
    queryFn: () => api<Page<Dataset>>("GET", datasetsPath),
  });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Experiment>();
  const [deleting, setDeleting] = useState<Experiment>();
  const { data, error, refetch } = list.query;

  return (
    <>
      <PageHeader title="Experiments">
        <Button onClick={() => setAdding(true)}>New experiment</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchBox
          label="Search experiments"
          value={list.filters.q}
          onChange={(value) => list.setFilter("q", value)}
        />
        <FilterSelect
          label="All datasets"
          value={list.filters.dataset_id}
          onChange={(value) => list.setFilter("dataset_id", value)}
          options={(datasets.data?.items ?? []).map((d) => [String(d.id), d.name])}
        />
        <FilterSelect
          label="All tasks"
          value={list.filters.task_type}
          onChange={(value) => list.setFilter("task_type", value)}
          options={TASKS}
        />
        <FilterSelect
          label="Any status"
          value={list.filters.status}
          onChange={(value) => list.setFilter("status", value)}
          options={STATUSES}
        />
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          From
          <input
            type="date"
            className="control w-auto"
            value={list.filters.date_from}
            max={list.filters.date_to || undefined}
            onChange={(e) => list.setFilter("date_from", e.target.value)}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          To
          <input
            type="date"
            className="control w-auto"
            value={list.filters.date_to}
            min={list.filters.date_from || undefined}
            onChange={(e) => list.setFilter("date_to", e.target.value)}
          />
        </label>
        {list.isFiltered && (
          <Button variant="quiet" onClick={list.clear}>
            Clear filters
          </Button>
        )}
      </div>

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data ? (
        <Loading label="Loading experiments…" />
      ) : data.items.length === 0 ? (
        list.isFiltered ? (
          <EmptyState title="No experiments match" text="Try another word or clear the filters." />
        ) : (
          <EmptyState
            title="No experiments yet"
            text="An experiment picks a dataset and the column you want to predict."
          >
            <Button onClick={() => setAdding(true)}>New experiment</Button>
          </EmptyState>
        )
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Task</th>
                <th>Predicts</th>
                <th className="text-right">Configurations</th>
                <th>Status</th>
                <th>Added</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((experiment) => (
                <tr key={experiment.id}>
                  <td className="min-w-52">
                    <Link to={`/experiments/${experiment.id}`} className="text-link">
                      {experiment.name}
                    </Link>
                    <p className="text-ink-soft">{experiment.dataset.name}</p>
                  </td>
                  <td className="first-letter:uppercase">{experiment.task_type}</td>
                  <td className="font-mono">{experiment.target_column}</td>
                  <td className="text-right tabular-nums">{experiment.run_count}</td>
                  <td>
                    <Badge value={experiment.status} />
                  </td>
                  <td className="whitespace-nowrap">{formatDate(experiment.created_at)}</td>
                  <td className="text-right whitespace-nowrap">
                    <Button
                      variant="quiet"
                      aria-label={`Edit ${experiment.name}`}
                      onClick={() => setEditing(experiment)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="quietDanger"
                      aria-label={`Delete ${experiment.name}`}
                      onClick={() => setDeleting(experiment)}
                    >
                      Delete
                    </Button>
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

      {adding && (
        <ExperimentForm datasetId={list.filters.dataset_id} onClose={() => setAdding(false)} />
      )}
      {editing && <ExperimentForm experiment={editing} onClose={() => setEditing(undefined)} />}
      {deleting && (
        <DeleteDialog
          path={`/experiments/${deleting.id}`}
          name={deleting.name}
          warning={experimentWarning(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  );
}
