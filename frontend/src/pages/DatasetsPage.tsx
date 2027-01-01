import { useState } from "react";
import { Link } from "react-router-dom";
import { CATEGORIES } from "../api/types";
import type { Dataset } from "../api/types";
import { DatasetForm } from "../components/DatasetForm";
import { IconTile } from "../components/Icon";
import { DeleteDialog, FilterSelect, SearchBox, useList } from "../components/lists";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  Loading,
  PageHeader,
  Pagination,
} from "../components/ui";
import { capitalize, formatBytes, formatDate, formatNumber } from "../format";

export function datasetWarning(dataset: Dataset): string {
  const count = dataset.experiment_count;
  if (count === 0) return "The CSV file is deleted too.";
  return `The CSV file and ${count === 1 ? "its experiment are" : `its ${count} experiments are`} deleted too.`;
}

export function DatasetsPage() {
  const list = useList<Dataset>("/datasets", ["q", "category", "missing", "sort"]);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<Dataset>();
  const [deleting, setDeleting] = useState<Dataset>();
  const { data, error, refetch } = list.query;

  return (
    <>
      <PageHeader title="Datasets" kind="dataset">
        <Button onClick={() => setUploading(true)}>Upload dataset</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox
          label="Search datasets"
          value={list.filters.q}
          onChange={(value) => list.setFilter("q", value)}
        />
        <FilterSelect
          label="All categories"
          value={list.filters.category}
          onChange={(value) => list.setFilter("category", value)}
          options={CATEGORIES.map((c) => [c, capitalize(c)])}
        />
        <FilterSelect
          label="Any missing values"
          value={list.filters.missing}
          onChange={(value) => list.setFilter("missing", value)}
          options={[
            ["yes", "Has missing values"],
            ["no", "No missing values"],
          ]}
        />
        <FilterSelect
          label="Newest first"
          value={list.filters.sort}
          onChange={(value) => list.setFilter("sort", value)}
          options={[
            ["name", "Name A to Z"],
            ["rows", "Most rows"],
          ]}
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
        <Loading label="Loading datasets…" />
      ) : data.items.length === 0 ? (
        list.isFiltered ? (
          <EmptyState title="No datasets match" text="Try another word or clear the filters." />
        ) : (
          <EmptyState
            title="No datasets yet"
            text="Upload a CSV file to see its columns, missing values and first rows."
          >
            <Button onClick={() => setUploading(true)}>Upload dataset</Button>
          </EmptyState>
        )
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th className="text-right">Rows</th>
                <th className="text-right">Columns</th>
                <th className="text-right">Missing</th>
                <th>Added</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((dataset) => (
                <tr key={dataset.id}>
                  <td className="min-w-64">
                    <div className="flex items-center gap-3">
                      <IconTile kind="dataset" />
                      <div>
                        <Link to={`/datasets/${dataset.id}`} className="text-link">
                          {dataset.name}
                        </Link>
                        <p className="text-ink-soft">
                          {dataset.original_filename}, {formatBytes(dataset.size_bytes)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <Badge value={dataset.category} />
                  </td>
                  <td className="text-right tabular-nums">{formatNumber(dataset.row_count)}</td>
                  <td className="text-right tabular-nums">{dataset.column_count}</td>
                  <td className="text-right tabular-nums">{formatNumber(dataset.missing_total)}</td>
                  <td className="whitespace-nowrap">{formatDate(dataset.created_at)}</td>
                  <td className="text-right whitespace-nowrap">
                    <IconButton
                      icon="edit"
                      label={`Edit ${dataset.name}`}
                      onClick={() => setEditing(dataset)}
                    />
                    <IconButton
                      icon="trash"
                      label={`Delete ${dataset.name}`}
                      danger
                      onClick={() => setDeleting(dataset)}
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

      {uploading && <DatasetForm onClose={() => setUploading(false)} />}
      {editing && <DatasetForm dataset={editing} onClose={() => setEditing(undefined)} />}
      {deleting && (
        <DeleteDialog
          path={`/datasets/${deleting.id}`}
          name={deleting.name}
          warning={datasetWarning(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  );
}
