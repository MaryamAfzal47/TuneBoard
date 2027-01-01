import { api } from "../api/client";
import { CATEGORIES } from "../api/types";
import type { Dataset } from "../api/types";
import { useUser } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { capitalize } from "../format";
import { Field, FormActions, FormError, Modal } from "./ui";
import { required, useForm } from "./useForm";

interface Values {
  file: File | null;
  name: string;
  category: string;
  description: string;
}

/** Uploads a new dataset, or edits the one it is given. */
export function DatasetForm({ dataset, onClose }: { dataset?: Dataset; onClose: () => void }) {
  const { plan } = useUser();
  const toast = useToast();
  const initial: Values = {
    file: null,
    name: dataset?.name ?? "",
    category: dataset?.category ?? "",
    description: dataset?.description ?? "",
  };
  const form = useForm({
    initial,
    check(values) {
      const errors = required(values, { name: "Name", category: "Category" });
      if (dataset) return errors;
      if (!values.file) errors.file = "Choose a CSV file.";
      else if (!values.file.name.toLowerCase().endsWith(".csv"))
        errors.file = "Only .csv files can be uploaded.";
      else if (values.file.size > plan.max_dataset_mb * 1024 * 1024)
        errors.file = `This file is over the ${plan.max_dataset_mb} MB limit of your plan.`;
      return errors;
    },
    save({ file, ...details }) {
      if (dataset) return api<Dataset>("PUT", `/datasets/${dataset.id}`, details);
      const body = new FormData();
      body.append("file", file!);
      for (const [key, value] of Object.entries(details)) body.append(key, value);
      return api<Dataset>("POST", "/datasets", body);
    },
    onSaved(saved) {
      toast(dataset ? "Dataset saved." : `Uploaded “${saved.name}”.`);
      onClose();
    },
  });

  function chooseFile(file: File | null) {
    const name =
      form.values.name || (file?.name.replace(/\.csv$/i, "").replace(/[_-]+/g, " ") ?? "");
    form.set({ file, name });
  }

  return (
    <Modal
      title={dataset ? "Edit dataset" : "Upload a dataset"}
      onClose={() => !form.busy && onClose()}
    >
      <form onSubmit={form.submit} noValidate className="space-y-4">
        <FormError error={form.error} />
        {!dataset && (
          <Field
            label="CSV file"
            error={form.errors.file}
            hint={`Up to ${plan.max_dataset_mb} MB, with column names in the first row and at least 20 rows.`}
          >
            {(props) => (
              <input
                {...props}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => chooseFile(e.target.files?.[0] ?? null)}
              />
            )}
          </Field>
        )}
        <Field label="Name" error={form.errors.name}>
          {(props) => (
            <input
              {...props}
              maxLength={100}
              value={form.values.name}
              onChange={(e) => form.set({ name: e.target.value })}
            />
          )}
        </Field>
        <Field label="Category" error={form.errors.category}>
          {(props) => (
            <select
              {...props}
              value={form.values.category}
              onChange={(e) => form.set({ category: e.target.value })}
            >
              <option value="">Choose a category</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {capitalize(category)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Description (optional)" error={form.errors.description}>
          {(props) => (
            <textarea
              {...props}
              rows={3}
              maxLength={500}
              value={form.values.description}
              onChange={(e) => form.set({ description: e.target.value })}
            />
          )}
        </Field>
        <FormActions
          busy={form.busy && (dataset ? "Saving…" : "Uploading…")}
          save={dataset ? "Save dataset" : "Upload dataset"}
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
}
