import { useState } from "react";
import type { Run } from "../api/types";
import { FilterSelect, SearchBox, useList } from "../components/lists";
import { RunForm, RUN_STATUSES, useAlgorithms } from "../components/RunForm";
import { RunTable } from "../components/RunTable";
import { Button, EmptyState, ErrorState, Loading, PageHeader, Pagination } from "../components/ui";

export function RunsPage() {
  const list = useList<Run>("/runs", ["q", "algorithm", "status"]);
  const algorithms = useAlgorithms().data ?? {};
  const [adding, setAdding] = useState(false);
  const { data, error, refetch } = list.query;

  return (
    <>
      <PageHeader title="Configurations" kind="configuration">
        <Button onClick={() => setAdding(true)}>Add configuration</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox
          label="Search configurations"
          value={list.filters.q}
          onChange={(value) => list.setFilter("q", value)}
        />
        <FilterSelect
          label="All algorithms"
          value={list.filters.algorithm}
          onChange={(value) => list.setFilter("algorithm", value)}
          options={Object.entries(algorithms).map(([key, item]) => [key, item.label])}
        />
        <FilterSelect
          label="Any status"
          value={list.filters.status}
          onChange={(value) => list.setFilter("status", value)}
          options={RUN_STATUSES}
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
        <Loading label="Loading configurations…" />
      ) : data.items.length > 0 ? (
        <RunTable runs={data.items} showExperiment />
      ) : list.isFiltered ? (
        <EmptyState title="No configurations match" text="Try another word or clear the filters." />
      ) : (
        <EmptyState
          title="No configurations yet"
          text="A configuration is one algorithm with its settings, inside an experiment."
        >
          <Button onClick={() => setAdding(true)}>Add configuration</Button>
        </EmptyState>
      )}
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.page_size}
          total={data.total}
          onChange={list.setPage}
        />
      )}
      {adding && <RunForm onClose={() => setAdding(false)} />}
    </>
  );
}
