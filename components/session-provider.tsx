"use client";

import { createContext, useContext, useMemo } from "react";
import type { Permission } from "@/lib/permissions";
import type { Role } from "@prisma/client";

export interface SessionUser {
  id: string;
  name: string;
  username: string;
  role: Role;
}

interface SessionContextValue {
  user: SessionUser;
  permissions: Permission[];
  can: (permission: Permission) => boolean;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({
  user,
  permissions,
  children,
}: {
  user: SessionUser;
  permissions: Permission[];
  children: React.ReactNode;
}) {
  const value = useMemo<SessionContextValue>(() => {
    const set = new Set(permissions);
    return {
      user,
      permissions,
      can: (permission: Permission) => user.role === "OWNER" || set.has(permission),
    };
  }, [user, permissions]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used within <SessionProvider>");
  return ctx;
}
