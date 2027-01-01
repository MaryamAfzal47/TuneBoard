import { createContext, useCallback, useContext, useState } from "react";
import type { ReactNode } from "react";
import { Icon } from "../components/Icon";

type Kind = "success" | "error";
interface Toast {
  id: number;
  kind: Kind;
  text: string;
}

const ToastContext = createContext<(text: string, kind?: Kind) => void>(() => {});
export const useToast = () => useContext(ToastContext);

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const remove = useCallback(
    (id: number) => setToasts((all) => all.filter((t) => t.id !== id)),
    [],
  );
  const show = useCallback(
    (text: string, kind: Kind = "success") => {
      const id = nextId++;
      setToasts((all) => [...all, { id, kind, text }]);
      setTimeout(() => remove(id), kind === "error" ? 8000 : 4000);
    },
    [remove],
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex max-w-sm animate-rise items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-medium text-white shadow-lift ${
              toast.kind === "error" ? "bg-danger" : "bg-ink"
            }`}
          >
            <Icon name={toast.kind === "error" ? "alert" : "check"} />
            <span>{toast.text}</span>
            <button
              onClick={() => remove(toast.id)}
              aria-label="Close message"
              className="opacity-80 hover:opacity-100"
            >
              <Icon name="close" className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
