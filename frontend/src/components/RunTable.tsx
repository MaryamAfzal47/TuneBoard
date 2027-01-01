import { useState } from "react";
import { Link } from "react-router-dom";
import type { Run } from "../api/types";
import { formatDate } from "../format";
import { DeleteDialog } from "./lists";
import { RunForm, useAlgorithms } from "./RunForm";
import { Badge, Button } from "./ui";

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
                <td className="min-w-44 font-medium">
                  {run.name}
                  {showExperiment && (
                    <p className="font-normal">
                      <Link to={`/experiments/${run.experiment.id}`} className="text-link">
                        {run.experiment.name}
                      </Link>
                    </p>
                  )}
                </td>
                <td className="whitespace-nowrap">
                  {algorithms?.[run.algorithm]?.label ?? run.algorithm}
                </td>
                <td>
                  <ul className="flex flex-wrap gap-1.5 font-mono text-xs">
                    {Object.entries(run.hyperparams).map(([name, value]) => (
                      <li key={name} className="rounded bg-paper px-1.5 py-0.5 whitespace-nowrap">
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
                  <Button
                    variant="quiet"
                    aria-label={`Edit ${run.name}`}
                    onClick={() => setEditing(run)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="quietDanger"
                    aria-label={`Delete ${run.name}`}
                    onClick={() => setDeleting(run)}
                  >
                    Delete
                  </Button>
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
