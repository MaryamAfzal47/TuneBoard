import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth, useUser } from "../context/AuthContext";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";
import { Badge } from "./ui";

export const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { to: "/datasets", label: "Datasets", icon: "dataset" },
  { to: "/experiments", label: "Experiments", icon: "experiment" },
  { to: "/configurations", label: "Configurations", icon: "configuration" },
  { to: "/profile", label: "Profile", icon: "profile" },
];

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-display text-lg font-medium tracking-tight">
      <img src="/icon.svg" alt="" className="size-9 rounded-xl ring-1 ring-white/25" />
      TuneBoard
    </span>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

export function Layout() {
  const user = useUser();
  const { logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const links = [...NAV];
  if (user.role === "admin") links.push({ to: "/admin", label: "Admin", icon: "admin" });

  return (
    <div className="min-h-screen md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
      <div className="p-3 md:sticky md:top-0 md:h-screen md:pr-0">
        <header className="card overflow-y-auto md:flex md:h-full md:flex-col">
          <div className="flex items-center justify-between px-4 py-4 md:px-5 md:pt-6">
            <Logo />
            <button
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-controls="menu"
              className="flex items-center gap-2 rounded-full bg-paper px-4 py-2 text-sm font-semibold md:hidden"
            >
              <Icon name={open ? "close" : "menu"} className="size-4" />
              Menu
            </button>
          </div>
          <div
            id="menu"
            className={`${open ? "flex" : "hidden"} flex-1 flex-col justify-between gap-4 md:flex`}
          >
            <nav aria-label="Main" className="flex flex-col gap-1 px-3 py-2">
              {links.map(({ to, label, icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[0.95rem] transition-colors ${
                      isActive
                        ? "bg-brand font-semibold text-white"
                        : "font-medium text-ink-soft hover:bg-paper hover:text-ink"
                    }`
                  }
                >
                  <Icon name={icon} />
                  {label}
                </NavLink>
              ))}
            </nav>
            <div className="m-3 rounded-2xl bg-paper p-3.5 text-sm">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-amber font-semibold"
                >
                  {initials(user.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{user.name}</p>
                  <p className="truncate text-ink-soft">{user.email}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <Badge value={user.plan.code} label={`${user.plan.name} plan`} />
                <button
                  onClick={logout}
                  className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 font-medium text-ink-soft hover:text-ink"
                >
                  <Icon name="logout" className="size-4" />
                  Log out
                </button>
              </div>
            </div>
          </div>
        </header>
      </div>
      <main
        key={pathname}
        className="mx-auto w-full max-w-7xl min-w-0 animate-rise px-3 pt-1 pb-8 md:px-5 md:pt-3"
      >
        <Outlet />
      </main>
    </div>
  );
}
