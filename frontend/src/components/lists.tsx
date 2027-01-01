import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, queryString } from "../api/client";
import type { Page } from "../api/types";
import { useToast } from "../context/ToastContext";
import { Icon } from "./Icon";
import { Button, Modal } from "./ui";

/** A searchable list. Its filters live in the address, so a refresh keeps them. */
export function useList<T>(path: string, filterNames: string[]) {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(filterNames.map((name) => [name, params.get(name) ?? ""]));
  const page = Math.max(1, Number(params.get("page")) || 1);
  const url = path + queryString({ ...filters, page });
  const query = useQuery({
    queryKey: [url],
    queryFn: () => api<Page<T>>("GET", url),
    placeholderData: keepPreviousData,
  });

  const setFilter = useCallback(
    (name: string, value: string) =>
      setParams(
        (old) => {
          if (value) old.set(name, value);
          else old.delete(name);
          if (name !== "page") old.delete("page");
          return old;
        },
        { replace: true },
      ),
    [setParams],
  );
  return {
    query,
    filters,
    setFilter,
    setPage: useCallback((next: number) => setFilter("page", String(next)), [setFilter]),
    clear: () => setParams({}, { replace: true }),
    isFiltered: Object.values(filters).some(Boolean),
  };
}

export function SearchBox({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const [text, setText] = useState(value);
  const sent = useRef(value);
  useEffect(() => {
    // Changed from outside, for example by "Clear filters".
    if (value !== sent.current) {
      sent.current = value;
      setText(value);
    }
  }, [value]);
  useEffect(() => {
    if (text === sent.current) return;
    const timer = setTimeout(() => {
      sent.current = text;
      onChange(text);
    }, 300);
    return () => clearTimeout(timer);
  }, [text, onChange]);
  return (
    <div className="relative w-full sm:max-w-72">
      <Icon
        name="search"
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft"
      />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="control pl-10"
      />
    </div>
  );
}

export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [value: string, label: string][];
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="control w-auto max-w-full"
    >
      <option value="">{label}</option>
      {options.map(([key, text]) => (
        <option key={key} value={key}>
          {text}
        </option>
      ))}
    </select>
  );
}

/** Asks before deleting, then deletes and reports the result. */
export function DeleteDialog({
  path,
  name,
  warning,
  onClose,
  onDeleted,
}: {
  path: string;
  name: string;
  warning?: string;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => api("DELETE", path),
    onSuccess: () => {
      toast(`Deleted “${name}”.`);
      onClose();
      onDeleted?.();
      // The record itself is gone, so only refresh what is still on screen.
      queryClient.removeQueries({ queryKey: [path] });
      queryClient.invalidateQueries();
    },
    onError: (error) => toast(error.message, "error"),
  });
  return (
    <Modal title={`Delete “${name}”?`} onClose={() => !remove.isPending && onClose()}>
      <p className="text-sm text-ink-soft">{warning} This cannot be undone.</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={remove.isPending} autoFocus>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={() => remove.mutate()}
          busy={remove.isPending && "Deleting…"}
        >
          Delete
        </Button>
      </div>
    </Modal>
  );
}
