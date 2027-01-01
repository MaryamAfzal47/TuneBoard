import { useEffect } from "react";
import type { ReactNode } from "react";
import { Logo } from "./Layout";

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · TuneBoard`;
  }, [title]);
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-between bg-ink px-6 py-6 text-white lg:p-12">
        <Logo />
        <p className="mt-6 hidden max-w-md text-3xl leading-tight font-semibold lg:block">
          Keep every dataset, experiment and model setting in one place.
        </p>
        <span className="hidden text-sm text-white/70 lg:block">Operating Systems lab project</span>
      </div>
      <main className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <h1 className="mb-6 text-2xl font-semibold tracking-tight">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}
