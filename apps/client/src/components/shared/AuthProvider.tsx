"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError, UNAUTHORIZED_EVENT, endSession } from "@/lib/apiConfig";
import { getCurrentAccount, type CurrentAccount } from "@/lib/auth/api";
import type { BloodGroup, StaffRole } from "@/lib/bloodconnect";

export type AuthUser = {
  id: string;
  email: string;
  type: "donor" | "staffMember";
  firstName: string;
  lastName: string;
  bloodGroup?: BloodGroup | null;
  hospitalId?: string;
  role?: StaffRole;
};

type AuthContextValue = {
  user: AuthUser | null;
  ready: boolean;
  /** Stores the signed-in user. The session itself is an httpOnly cookie set by the proxy. */
  login: (user: AuthUser) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Only a display snapshot is kept in the browser (no token): it lets the UI
// render immediately, and is replaced by GET /me as soon as that answers.
const USER_KEY = "user";
// Left over from before the cookie session; removed on load.
const LEGACY_TOKEN_KEY = "token";

function readSavedUser(): AuthUser | null {
  try {
    const saved = window.localStorage.getItem(USER_KEY);
    return saved ? (JSON.parse(saved) as AuthUser) : null;
  } catch {
    return null;
  }
}

function saveUser(user: AuthUser | null) {
  if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  else window.localStorage.removeItem(USER_KEY);
}

export function toAuthUser(account: CurrentAccount): AuthUser {
  return {
    id: account.id,
    email: account.email,
    type: account.type,
    firstName: account.firstName,
    lastName: account.lastName,
    ...(account.type === "donor"
      ? { bloodGroup: account.bloodGroup ?? null }
      : { hospitalId: account.hospitalId, role: account.role }),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  const clearUser = useCallback(() => {
    saveUser(null);
    setUser(null);
  }, []);

  // Restore the snapshot, then confirm (and refresh) it against the server.
  useEffect(() => {
    let active = true;
    window.localStorage.removeItem(LEGACY_TOKEN_KEY);
    const saved = readSavedUser();
    queueMicrotask(() => {
      if (!active) return;
      setUser(saved);
      if (!saved) setReady(true);
    });
    if (saved) {
      getCurrentAccount()
        .then((account) => {
          if (!active) return;
          const fresh = toAuthUser(account);
          saveUser(fresh);
          setUser(fresh);
        })
        .catch((caught: unknown) => {
          // 401/403: the session expired or the account was deactivated.
          // Anything else (e.g. API down): keep the snapshot for now.
          if (
            active &&
            caught instanceof ApiError &&
            (caught.status === 401 || caught.status === 403)
          ) {
            clearUser();
          }
        })
        .finally(() => {
          if (active) setReady(true);
        });
    }
    return () => {
      active = false;
    };
  }, [clearUser]);

  // Any API call answering 401 means the session is gone.
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, clearUser);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, clearUser);
  }, [clearUser]);

  const login = useCallback((nextUser: AuthUser) => {
    saveUser(nextUser);
    setUser(nextUser);
  }, []);

  const logout = useCallback(async () => {
    clearUser();
    await endSession();
  }, [clearUser]);

  const value = useMemo(
    () => ({ user, ready, login, logout }),
    [user, ready, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
