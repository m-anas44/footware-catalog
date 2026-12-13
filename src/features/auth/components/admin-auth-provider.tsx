"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { authApi } from "@/features/auth/api/auth-api";
import type { LoginSchemaInput } from "@/features/auth/schemas/auth-schema";
import { registerUnauthorizedHandler } from "@/lib/api/axios";
import type { AdminUser } from "@/types";

interface AdminAuthContextValue {
  admin: AdminUser | null;
  isLoading: boolean;
  login: (credentials: LoginSchemaInput) => Promise<AdminUser>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentAdmin = await authApi.getMe();
      setAdmin(currentAdmin);
    } catch {
      setAdmin(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    authApi
      .getMe()
      .then((currentAdmin) => {
        if (active) setAdmin(currentAdmin);
      })
      .catch(() => {
        if (active) setAdmin(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setAdmin(null);
      if (pathname !== "/admin/login") {
        toast.error("Your session has expired. Please sign in again.");
        router.replace("/admin/login");
      }
    });
    return () => {
      registerUnauthorizedHandler(null);
    };
  }, [pathname, router]);

  const login = useCallback(
    async (credentials: LoginSchemaInput): Promise<AdminUser> => {
      const signedInAdmin = await authApi.login(credentials);
      setAdmin(signedInAdmin);
      return signedInAdmin;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setAdmin(null);
      router.replace("/admin/login");
    }
  }, [router]);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      admin,
      isLoading,
      login,
      logout,
      refreshSession,
    }),
    [admin, isLoading, login, logout, refreshSession]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider.");
  }
  return ctx;
}
