import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Dataset, Experiment, Page, Task } from "../api/types";
import { useUser } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ErrorState, Field, FormActions, FormError, Loading, Modal } from "./ui";
import { required, useForm } from "./useForm";

export const STATUSES: [string, string][] = [
  ["draft", "Draft"],
  ["ready", "Ready"],
  ["archived", "Archived"],
];
export const TASKS: [Task, string][] = [
  ["classification", "Classification"],
  ["regression", "Regression"],
];

interface Props {
  experiment?: Experiment;
  /** Preselected when adding from a dataset. */
  datasetId?: string;
  onClose: () => void;
}

export function ExperimentForm(props: Props) {
  const path = "/datasets?sort=name&page_size=100";
  const datasets = useQuery({ queryKey: [path], queryFn: () => api<Page<Dataset>>("GET", path) });
  const title = props.experiment ? "Edit experiment" : "New experiment";
  if (datasets.data)
    return <ExperimentFields {...props} title={title} datasets={datasets.data.items} />;
  return (
    <Modal title={title} onClose={props.onClose}>
      {datasets.error ? (
        <ErrorState error={datasets.error} onRetry={datasets.refetch} />
      ) : (
        <Loading label="Loading your datasets…" />
      )}
    </Modal>
  );
}

function ExperimentFields({
  experiment,
  datasetId,
  onClose,
  title,
  datasets,
}: Props & { title: string; datasets: Dataset[] }) {
  const user = useUser();
  const toast = useToast();
  const form = useForm({
    initial: {
      name: experiment?.name ?? "",
      dataset_id: String(experiment?.dataset.id ?? datasetId ?? ""),
      task_type: (experiment?.task_type ?? "classification") as Task,
      target_column: experiment?.target_column ?? "",
      test_size: experiment?.test_size ?? user.settings.default_test_size ?? 0.2,
      status: experiment?.status ?? "draft",
      notes: experiment?.notes ?? "",
    },
    check: (values) =>
      required(values, { name: "Name", dataset_id: "Dataset", target_column: "Target column" }),
    save: (values) =>
      api<Experiment>(
        experiment ? "PUT" : "POST",
        experiment ? `/experiments/${experiment.id}` : "/experiments",
        {
          ...values,
          dataset_id: Number(values.dataset_id),
        },
      ),
    onSaved(saved) {
      toast(experiment ? "Experiment saved." : `Added “${saved.name}”.`);
      onClose();
    },
  });
  const { values, errors, set } = form;
  const columns = datasets.find((d) => String(d.id) === values.dataset_id)?.columns ?? [];
  const percent = Math.round(values.test_size * 100);

  return (
    <Modal title={title} onClose={() => !form.busy && onClose()}>
      <form onSubmit={form.submit} noValidate className="space-y-4">
        <FormError error={form.error} />
        <Field label="Name" error={errors.name}>
          {(props) => (
            <input
              {...props}
              maxLength={100}
              value={values.name}
              onChange={(e) => set({ name: e.target.value })}
            />
          )}
        </Field>
        <Field
          label="Dataset"
          error={errors.dataset_id}
          hint={datasets.length === 0 ? "Upload a dataset first." : undefined}
        >
          {(props) => (
            <select
              {...props}
              value={values.dataset_id}
              onChange={(e) => set({ dataset_id: e.target.value, target_column: "" })}
            >
              <option value="">Choose a dataset</option>
              {datasets.map((dataset) => (
                <option key={dataset.id} value={dataset.id}>
                  {dataset.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Task" error={errors.task_type}>
            {(props) => (
              <select
                {...props}
                value={values.task_type}
                onChange={(e) => set({ task_type: e.target.value as Task })}
              >
                {TASKS.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Target column" error={errors.target_column}>
            {(props) => (
              <select
                {...props}
                value={values.target_column}
                disabled={columns.length === 0}
                onChange={(e) => set({ target_column: e.target.value })}
              >
                <option value="">Choose what to predict</option>
                {columns.map((column) => (
                  <option key={column.name} value={column.name}>
                    {column.name} ({column.type})
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label={`Test set: ${percent}%`} error={errors.test_size}>
            {(props) => (
              <input
                {...props}
                className="w-full accent-brand"
                type="range"
                min={10}
                max={50}
                step={5}
                value={percent}
                onChange={(e) => set({ test_size: Number(e.target.value) / 100 })}
              />
            )}
          </Field>
          <Field label="Status" error={errors.status}>
            {(props) => (
              <select
                {...props}
                value={values.status}
                onChange={(e) => set({ status: e.target.value as Experiment["status"] })}
              >
                {STATUSES.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <Field label="Notes (optional)" error={errors.notes}>
          {(props) => (
            <textarea
              {...props}
              rows={3}
              maxLength={1000}
              value={values.notes}
              onChange={(e) => set({ notes: e.target.value })}
            />
          )}
        </Field>
        <FormActions
          busy={form.busy && "Saving…"}
          save={experiment ? "Save experiment" : "Add experiment"}
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
}
