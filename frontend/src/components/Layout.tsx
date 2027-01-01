import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth, useUser } from "../context/AuthContext";
import { Badge } from "./ui";

export const NAV = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/datasets", label: "Datasets" },
  { to: "/experiments", label: "Experiments" },
  { to: "/configurations", label: "Configurations" },
  { to: "/profile", label: "Profile" },
];

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <img src="/icon.svg" alt="" className="size-7" />
      TuneBoard
    </span>
  );
}

export function Layout() {
  const user = useUser();
  const { logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const links = [...NAV];
  if (user.role === "admin") links.push({ to: "/admin", label: "Admin" });

  return (
    <div className="min-h-screen md:grid md:grid-cols-[14rem_1fr]">
      <header className="bg-ink text-white md:sticky md:top-0 md:flex md:h-screen md:flex-col">
        <div className="flex items-center justify-between px-5 py-4">
          <Logo />
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="menu"
            className="rounded border border-white/30 px-3 py-1.5 text-sm md:hidden"
          >
            Menu
          </button>
        </div>
        <div
          id="menu"
          className={`${open ? "flex" : "hidden"} flex-1 flex-col justify-between md:flex`}
        >
          <nav aria-label="Main" className="flex flex-col gap-0.5 px-3 py-2">
            {links.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2 text-sm focus-visible:outline-amber ${
                    isActive
                      ? "bg-white/15 font-medium"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-white/15 px-5 py-4 text-sm">
            <p className="truncate font-medium">{user.name}</p>
            <p className="truncate text-white/70">{user.email}</p>
            <div className="mt-3 flex items-center justify-between">
              <Badge value={user.plan.code} label={`${user.plan.name} plan`} />
              <button
                onClick={logout}
                className="text-white/80 underline-offset-2 hover:text-white hover:underline focus-visible:outline-amber"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl min-w-0 px-4 py-6 md:px-8 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}
