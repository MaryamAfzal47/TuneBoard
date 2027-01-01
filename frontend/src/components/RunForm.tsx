import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Algorithms, Experiment, Page, ParamSpec, ParamValue, Run } from "../api/types";
import { useToast } from "../context/ToastContext";
import { ErrorState, Field, FormActions, FormError, Loading, Modal } from "./ui";
import { required, useForm } from "./useForm";

export const RUN_STATUSES: [string, string][] = [
  ["draft", "Draft"],
  ["ready", "Ready"],
];

export function useAlgorithms() {
  return useQuery({
    queryKey: ["/algorithms"],
    queryFn: () => api<Algorithms>("GET", "/algorithms"),
    staleTime: Infinity,
  });
}

interface Props {
  run?: Run;
  /** Set when adding inside an experiment. Without it the form asks for one. */
  experiment?: Pick<Experiment, "id" | "name" | "task_type">;
  onClose: () => void;
}

export function RunForm(props: Props) {
  const algorithms = useAlgorithms();
  const known = props.run?.experiment ?? props.experiment;
  const path = "/experiments?page_size=100";
  const experiments = useQuery({
    queryKey: [path],
    queryFn: () => api<Page<Experiment>>("GET", path),
    enabled: !known,
  });
  const title = props.run ? "Edit configuration" : "Add configuration";
  const choices = known ? [known] : experiments.data?.items;
  if (algorithms.data && choices) {
    return (
      <RunFields
        {...props}
        title={title}
        algorithms={algorithms.data}
        experiments={choices}
        fixed={!!known}
      />
    );
  }
  const error = algorithms.error ?? experiments.error;
  return (
    <Modal title={title} onClose={props.onClose}>
      {error ? <ErrorState error={error} /> : <Loading />}
    </Modal>
  );
}

const defaults = (params: Record<string, ParamSpec>) =>
  Object.fromEntries(
    Object.entries(params).map(([name, spec]) => [name, String(spec.default ?? "")]),
  );

/** Text from the form to a value for the API. Wrong text is sent as it is, so the server can explain it. */
function toValue(text: string, spec: ParamSpec): ParamValue {
  if (spec.type === "choice") return text;
  if (text.trim() === "") return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : text;
}

type FieldsProps = Props & {
  title: string;
  algorithms: Algorithms;
  experiments: Pick<Experiment, "id" | "name" | "task_type">[];
  fixed: boolean;
};

function RunFields({ run, onClose, title, algorithms, experiments, fixed }: FieldsProps) {
  const toast = useToast();
  const form = useForm({
    initial: {
      experiment_id: fixed ? String(experiments[0].id) : "",
      name: run?.name ?? "",
      algorithm: run?.algorithm ?? "",
      status: run?.status ?? "draft",
      params: run
        ? Object.fromEntries(
            Object.entries(run.hyperparams).map(([name, value]) => [name, String(value ?? "")]),
          )
        : ({} as Record<string, string>),
    },
    check: (values) =>
      required(values, { experiment_id: "Experiment", name: "Name", algorithm: "Algorithm" }),
    save({ experiment_id, params, ...rest }) {
      const specs = algorithms[rest.algorithm].params;
      const hyperparams = Object.fromEntries(
        Object.entries(specs).map(([name, spec]) => [name, toValue(params[name], spec)]),
      );
      return run
        ? api<Run>("PUT", `/runs/${run.id}`, { ...rest, hyperparams })
        : api<Run>("POST", "/runs", { ...rest, hyperparams, experiment_id: Number(experiment_id) });
    },
    onSaved(saved) {
      toast(run ? "Configuration saved." : `Added “${saved.name}”.`);
      onClose();
    },
  });
  const { values, errors, set } = form;
  const experiment = experiments.find((item) => String(item.id) === values.experiment_id);
  const available = Object.entries(algorithms).filter(
    ([, a]) => !experiment || a.tasks.includes(experiment.task_type),
  );
  const specs = algorithms[values.algorithm]?.params ?? {};

  function chooseExperiment(id: string) {
    const task = experiments.find((item) => String(item.id) === id)?.task_type;
    const fits = !task || !values.algorithm || algorithms[values.algorithm].tasks.includes(task);
    set(fits ? { experiment_id: id } : { experiment_id: id, algorithm: "", params: {} });
  }

  return (
    <Modal title={title} onClose={() => !form.busy && onClose()}>
      <form onSubmit={form.submit} noValidate className="space-y-4">
        <FormError error={form.error} />
        {fixed ? (
          <p className="text-sm text-ink-soft">In experiment: {experiments[0].name}</p>
        ) : (
          <Field
            label="Experiment"
            error={errors.experiment_id}
            hint={experiments.length === 0 ? "Add an experiment first." : undefined}
          >
            {(props) => (
              <select
                {...props}
                value={values.experiment_id}
                onChange={(e) => chooseExperiment(e.target.value)}
              >
                <option value="">Choose an experiment</option>
                {experiments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Algorithm" error={errors.algorithm}>
            {(props) => (
              <select
                {...props}
                value={values.algorithm}
                onChange={(e) =>
                  set({
                    algorithm: e.target.value,
                    params: defaults(algorithms[e.target.value]?.params ?? {}),
                  })
                }
              >
                <option value="">Choose an algorithm</option>
                {available.map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Status" error={errors.status}>
            {(props) => (
              <select
                {...props}
                value={values.status}
                onChange={(e) => set({ status: e.target.value as Run["status"] })}
              >
                {RUN_STATUSES.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {Object.entries(specs).map(([name, spec]) => {
            const change = (value: string) => set({ params: { ...values.params, [name]: value } });
            const range = `${spec.min} to ${spec.max}${spec.optional ? ", or empty for no limit" : ""}`;
            return (
              <Field
                key={name}
                label={spec.label}
                error={errors[name]}
                hint={spec.type === "choice" ? undefined : range}
              >
                {(props) =>
                  spec.type === "choice" ? (
                    <select
                      {...props}
                      value={values.params[name]}
                      onChange={(e) => change(e.target.value)}
                    >
                      {spec.options!.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      {...props}
                      inputMode="decimal"
                      value={values.params[name]}
                      onChange={(e) => change(e.target.value)}
                    />
                  )
                }
              </Field>
            );
          })}
        </div>
        {values.algorithm && Object.keys(specs).length === 0 && (
          <p className="text-sm text-ink-soft">This algorithm has no settings to tune.</p>
        )}
        <FormActions
          busy={form.busy && "Saving…"}
          save={run ? "Save configuration" : "Add configuration"}
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
}
