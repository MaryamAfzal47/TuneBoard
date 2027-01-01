import { useState } from "react";
import { Link } from "react-router-dom";
import type { Run } from "../api/types";
import { formatDate } from "../format";
import { DeleteDialog } from "./lists";
import { IconTile } from "./Icon";
import { RunForm, useAlgorithms } from "./RunForm";
import { Badge, IconButton } from "./ui";

export function RunTable({
  runs,
  showExperiment = false,
}: {
  runs: Run[];
  showExperiment?: boolean;
}) {
  const algorithms = useAlgorithms().data;
  const [editing, setEditing] = useState<Run>();
  const [deleting, setDeleting] = useState<Run>();
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Algorithm</th>
              <th>Settings</th>
              <th>Status</th>
              <th>Added</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {runs.map((run) => (
              <tr key={run.id}>
                <td className="min-w-60 font-semibold">
                  <div className="flex items-center gap-3">
                    <IconTile kind="configuration" />
                    <div>
                      {run.name}
                      {showExperiment && (
                        <p className="font-normal">
                          <Link
                            to={`/experiments/${run.experiment.id}`}
                            className="font-medium text-ink-soft underline-offset-4 hover:text-brand hover:underline"
                          >
                            {run.experiment.name}
                          </Link>
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap">
                  {algorithms?.[run.algorithm]?.label ?? run.algorithm}
                </td>
                <td>
                  <ul className="flex flex-wrap gap-1.5 font-mono text-xs">
                    {Object.entries(run.hyperparams).map(([name, value]) => (
                      <li
                        key={name}
                        className="rounded-md bg-brand-soft/70 px-2 py-1 whitespace-nowrap"
                      >
                        {name}={value ?? "none"}
                      </li>
                    ))}
                    {Object.keys(run.hyperparams).length === 0 && (
                      <li className="font-sans text-sm text-ink-soft">None to tune</li>
                    )}
                  </ul>
                </td>
                <td>
                  <Badge value={run.status} />
                </td>
                <td className="whitespace-nowrap">{formatDate(run.created_at)}</td>
                <td className="text-right whitespace-nowrap">
                  <IconButton
                    icon="edit"
                    label={`Edit ${run.name}`}
                    onClick={() => setEditing(run)}
                  />
                  <IconButton
                    icon="trash"
                    label={`Delete ${run.name}`}
                    danger
                    onClick={() => setDeleting(run)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <RunForm run={editing} onClose={() => setEditing(undefined)} />}
      {deleting && (
        <DeleteDialog
          path={`/runs/${deleting.id}`}
          name={deleting.name}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  );
}
