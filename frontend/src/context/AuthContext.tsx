import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ApiError, api, setSessionEndHandler, tokenStore } from "../api/client";
import type { User } from "../api/types";

interface Session {
  token: string;
  user: User;
}

interface Auth {
  /** "checking" while a saved login is being restored after a refresh. */
  status: "checking" | "in" | "out" | "error";
  user: User | null;
  start: (session: Session) => void;
  setUser: (user: User) => void;
  logout: () => void;
  retry: () => void;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Auth["status"]>(tokenStore.get() ? "checking" : "out");

  const logout = useCallback(() => {
    tokenStore.clear();
    queryClient.clear();
    setUser(null);
    setStatus("out");
  }, [queryClient]);

  const start = useCallback((session: Session) => {
    tokenStore.set(session.token);
    setUser(session.user);
    setStatus("in");
  }, []);

  const restore = useCallback(() => {
    if (!tokenStore.get()) return;
    setStatus("checking");
    api<User>("GET", "/auth/me").then(
      (me) => {
        setUser(me);
        setStatus("in");
      },
      (error) => {
        // Keep the login if only the server was down. A 401 logs out by itself.
        if (!(error instanceof ApiError && error.status === 401)) setStatus("error");
      },
    );
  }, []);

  useEffect(() => {
    setSessionEndHandler(logout);
    restore();
  }, [logout, restore]);

  const value = useMemo(
    () => ({ status, user, start, setUser, logout, retry: restore }),
    [status, user, start, logout, restore],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth needs AuthProvider");
  return auth;
}

/** For pages behind RequireAuth, where someone is always logged in. */
export function useUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error("useUser needs a logged-in user");
  return user;
}
