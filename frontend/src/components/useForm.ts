import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent } from "react";
import { ApiError } from "../api/client";

interface Options<V, R> {
  initial: V;
  /** Messages for fields that are wrong. The server checks everything again. */
  check?: (values: V) => Record<string, string>;
  save: (values: V) => Promise<R>;
  onSaved: (result: R) => void;
}

/** State, checks and saving for one form. */
export function useForm<V extends object, R>({ initial, check, save, onSaved }: Options<V, R>) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: (result) => {
      queryClient.invalidateQueries();
      onSaved(result);
    },
    onError: (error) => setErrors(error instanceof ApiError ? error.fields : {}),
  });

  return {
    values,
    errors,
    busy: mutation.isPending,
    error: mutation.error,
    set(changes: Partial<V>) {
      setValues((old) => ({ ...old, ...changes }));
      setErrors((old) =>
        Object.fromEntries(Object.entries(old).filter(([field]) => !(field in changes))),
      );
    },
    reset: setValues,
    submit(event: FormEvent) {
      event.preventDefault();
      if (mutation.isPending) return;
      mutation.reset();
      const found = check?.(values) ?? {};
      setErrors(found);
      if (Object.keys(found).length === 0) mutation.mutate(values);
    },
  };
}

/** Marks empty fields: required(values, { name: "Name" }). */
export function required<V extends object>(values: V, labels: Partial<Record<keyof V, string>>) {
  const errors: Record<string, string> = {};
  for (const [field, label] of Object.entries(labels)) {
    const value = values[field as keyof V];
    if (value === null || value === undefined || String(value).trim() === "") {
      errors[field] = `${label} is required.`;
    }
  }
  return errors;
}
