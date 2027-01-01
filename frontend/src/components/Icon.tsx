const PATHS = {
  dashboard: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z",
  dataset:
    "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6",
  experiment:
    "M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 14.5h9",
  configuration: "M6 3v8M6 15v6M12 3v3M12 10v11M18 3v10M18 17v4M3.5 13h5M9.5 8h5M15.5 15h5",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.6-3.6 3.7-5.5 7.5-5.5s6.9 1.9 7.5 5.5",
  admin:
    "M12 3l8 3v6c0 4.500-3.300 7.800-8 9-4.700-1.200-8-4.500-8-9V6zM9 12l2.200 2.200L15.200 10",
  edit: "M4 20l1-4.500L16 4.500a2 2 0 0 1 2.800 0l.7.7a2 2 0 0 1 0 2.800L8.500 19zM14 6.500l3.500 3.500",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.500 4.500",
  back: "M19 12H5M11 6l-6 6 6 6",
  forward: "M5 12h14M13 6l6 6-6 6",
  logout: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
  close: "M6 6l12 12M18 6L6 18",
  menu: "M4 7h16M4 12h16M4 17h16",
  check: "M5 12.500l4.500 4.500L19 7.500",
  alert: "M12 7v6M12 16.500v.500M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
};
export type IconName = keyof typeof PATHS;

/** Decoration only: always put it beside text or an aria-label. */
export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

const TILE = {
  dataset: "bg-pink",
  experiment: "bg-amber",
  configuration: "bg-sky",
  profile: "bg-brand-soft",
  admin: "bg-brand-soft",
};
export type Kind = keyof typeof TILE;

/** The coloured square that marks what kind of record something is. */
export function IconTile({ kind }: { kind: Kind }) {
  return (
    <span className={`grid size-10 shrink-0 place-items-center rounded-xl text-ink ${TILE[kind]}`}>
      <Icon name={kind} />
    </span>
  );
}
