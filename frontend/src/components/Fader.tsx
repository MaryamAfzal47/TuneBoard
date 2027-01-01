/** A mixing-board fader. `level` runs from 0 (bottom) to 1 (top). */
export function Fader({
  level,
  cap = "bg-white",
  fill = "bg-amber",
  className = "h-36",
}: {
  level: number;
  cap?: string;
  fill?: string;
  className?: string;
}) {
  const height = `${level * 100}%`;
  return (
    <span aria-hidden="true" className={`relative block w-12 ${className}`}>
      <span className="absolute inset-y-0 left-1/2 w-2 -translate-x-1/2 rounded-full bg-white/20" />
      <span
        className={`fader-fill absolute bottom-0 left-1/2 w-2 -translate-x-1/2 rounded-full ${fill}`}
        style={{ height }}
      />
      <span
        className={`fader-cap absolute left-1/2 grid h-6 w-11 -translate-x-1/2 translate-y-1/2 place-items-center rounded-lg shadow-lift ${cap}`}
        style={{ bottom: height }}
      >
        <span className="h-0.5 w-6 rounded-full bg-ink/70" />
      </span>
    </span>
  );
}
