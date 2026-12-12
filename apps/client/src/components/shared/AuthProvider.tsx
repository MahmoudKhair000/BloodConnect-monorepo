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
import { delJWToken, setJWToken } from "@/lib/apiConfig";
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
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    let restoredUser: AuthUser | null = null;
    try {
      const savedUser = window.localStorage.getItem("user");
      const token = window.localStorage.getItem("token");
      if (savedUser && token) restoredUser = JSON.parse(savedUser) as AuthUser;
      else delJWToken();
    } catch {
      delJWToken();
    }
    queueMicrotask(() => {
      if (!active) return;
      setUser(restoredUser);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback((token: string, nextUser: AuthUser) => {
    setJWToken(token);
    window.localStorage.setItem("user", JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    delJWToken();
    setUser(null);
  }, []);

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
