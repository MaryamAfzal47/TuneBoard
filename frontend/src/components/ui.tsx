import { useEffect, useId, useRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon } from "./Icon";
import type { IconName, Kind } from "./Icon";

const BUTTON = {
  primary: "bg-brand text-white hover:bg-brand-deep",
  secondary: "border border-line bg-white text-ink hover:border-ink-soft/60",
  danger: "bg-danger text-white hover:brightness-90",
  secondaryDanger: "border border-line bg-white text-danger hover:border-danger",
  quiet: "text-ink-soft hover:bg-paper hover:text-ink",
  quietDanger: "text-danger hover:bg-danger-soft",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof BUTTON;
  /** Shows this text and blocks clicks while work is running. */
  busy?: string | false;
}

export function Button({
  variant = "primary",
  busy,
  children,
  className = "",
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || !!busy}
      className={`rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap transition disabled:opacity-60 ${BUTTON[variant]} ${className}`}
    >
      {busy || children}
    </button>
  );
}

/** A round button with only an icon. Its label is read out and shown on hover. */
export function IconButton({
  icon,
  label,
  danger = false,
  onClick,
}: {
  icon: IconName;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`inline-grid size-10 place-items-center rounded-full text-ink-soft transition-colors ${
        danger ? "hover:bg-danger-soft hover:text-danger" : "hover:bg-brand-soft hover:text-brand"
      }`}
    >
      <Icon name={icon} className="size-[1.1rem]" />
    </button>
  );
}

interface ControlProps {
  id: string;
  className: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
}

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: (props: ControlProps) => ReactNode;
}) {
  const id = useId();
  const note = error || hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children({
        id,
        className: "control",
        "aria-invalid": !!error,
        "aria-describedby": note ? `${id}-note` : undefined,
      })}
      {note && (
        <p id={`${id}-note`} className={`mt-1 text-sm ${error ? "text-danger" : "text-ink-soft"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

const BADGE: Record<string, string> = {
  ready: "bg-mint-soft text-mint-ink",
  draft: "bg-amber-soft text-amber-ink",
  admin: "bg-ink text-white",
  pro: "bg-brand-soft text-brand",
};

export function Badge({ value, label = value }: { value: string; label?: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap first-letter:uppercase ${
        BADGE[value] ?? "bg-ink/6 text-ink-soft"
      }`}
    >
      {label}
    </span>
  );
}

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · TuneBoard`;
  }, [title]);
}

const BAND: Record<Kind, string> = {
  dataset: "bg-pink",
  experiment: "bg-amber",
  configuration: "bg-sky",
  profile: "bg-brand-soft",
  admin: "bg-brand-soft",
};

/** The coloured band at the top of a page. `kind` picks its colour and icon. */
export function PageHeader({
  title,
  kind = "profile",
  children,
}: {
  title: string;
  kind?: Kind;
  children?: ReactNode;
}) {
  usePageTitle(title);
  return (
    <div
      className={`mb-5 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 md:min-h-32 md:px-8 ${BAND[kind]}`}
    >
      <div className="flex min-w-0 items-center gap-4">
        <span className="hidden size-14 shrink-0 place-items-center rounded-2xl bg-white sm:grid">
          <Icon name={kind} className="size-7" />
        </span>
        <h1 className="min-w-0 font-display text-2xl leading-tight font-medium tracking-tight wrap-anywhere md:text-3xl">
          {title}
        </h1>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 py-16 text-sm text-ink-soft"
    >
      <span className="size-5 animate-spin rounded-full border-[3px] border-brand-soft border-t-brand" />
      {label}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div role="alert" className="card px-6 py-10 text-center">
      <p className="font-medium text-danger">{error.message}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-ink-soft/25 px-6 py-14 text-center">
      <p className="font-display text-lg font-medium">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-ink-soft">{text}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function FormError({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
      {error.message}
    </p>
  );
}

/** Mount it to open it. The browser's <dialog> keeps the focus inside. */
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg animate-rise overflow-y-auto rounded-3xl bg-white p-6 text-ink shadow-lift sm:p-8"
    >
      <h2
        id={titleId}
        className="mb-5 pr-10 font-display text-xl font-medium tracking-tight wrap-anywhere"
      >
        {title}
      </h2>
      {children}
      {/* Last in the page order, so the first field gets the focus when this opens. */}
      <div className="absolute top-5 right-5">
        <IconButton icon="close" label="Close" onClick={onClose} />
      </div>
    </dialog>
  );
}

export function FormActions({
  busy,
  save,
  onCancel,
}: {
  busy: string | false;
  save: string;
  onCancel: () => void;
}) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <Button variant="secondary" onClick={onCancel} disabled={!!busy}>
        Cancel
      </Button>
      <Button type="submit" busy={busy}>
        {save}
      </Button>
    </div>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  // Deleting the last row of the last page leaves that page empty: step back.
  useEffect(() => {
    if (page > pages) onChange(pages);
  }, [page, pages, onChange]);
  if (pages === 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-end gap-3 text-sm">
      <span className="text-ink-soft">
        Page {page} of {pages}
      </span>
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  );
}
