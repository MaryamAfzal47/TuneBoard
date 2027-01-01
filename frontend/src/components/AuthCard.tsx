import type { ReactNode } from "react";
import { Fader } from "./Fader";
import { Logo } from "./Layout";
import { usePageTitle } from "./ui";

const BOARD: [level: number, color: string][] = [
  [0.45, "bg-pink"],
  [0.8, "bg-amber"],
  [0.6, "bg-sky"],
  [0.92, "bg-white"],
  [0.35, "bg-amber"],
  [0.7, "bg-pink"],
];

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  usePageTitle(title);
  return (
    <div className="grid min-h-screen content-start gap-3 p-3 lg:grid-cols-[1.1fr_1fr] lg:content-stretch">
      <div className="flex flex-col justify-between gap-10 overflow-hidden rounded-3xl bg-brand p-6 text-white lg:p-12">
        <Logo />
        <div aria-hidden="true" className="hidden justify-between lg:flex">
          {BOARD.map(([level, color], index) => (
            <Fader key={index} level={level} cap={color} fill={color} className="h-[38vh]" />
          ))}
        </div>
        <div className="hidden lg:block">
          <p className="max-w-lg font-display text-3xl leading-tight font-medium">
            Keep every dataset, experiment and model setting in one place.
          </p>
          <p className="mt-4 text-white/80">Operating Systems lab project</p>
        </div>
      </div>
      <main className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm animate-rise">
          <h1 className="mb-8 font-display text-3xl font-medium tracking-tight">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}
