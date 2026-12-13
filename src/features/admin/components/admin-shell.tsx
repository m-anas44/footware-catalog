"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAdminAuth } from "@/features/auth/components/admin-auth-provider";
import { AdminCatalogProvider } from "@/features/admin/components/admin-catalog-provider";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    href: "/admin",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/admin/products",
    label: "Products",
    icon: Package,
    exact: false,
  },
  {
    href: "/admin/categories",
    label: "Categories",
    icon: FolderTree,
    exact: false,
  },
];

function AdminNavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, isLoading, logout } = useAdminAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isLoginRoute = pathname === "/admin/login";

  useEffect(() => {
    if (!isLoginRoute && !isLoading && !admin) {
      router.replace("/admin/login");
    }
  }, [isLoginRoute, isLoading, admin, router]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (isLoading || !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/20 p-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          {isLoading ? "Verifying session..." : "Redirecting to sign in..."}
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      toast.success("Signed out successfully.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <AdminCatalogProvider>
      <div className="flex min-h-screen bg-muted/20">
        {/* Desktop Sidebar */}
        <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-background md:flex">
          <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
            <Image
              src="/logo.png"
              alt="A Collection"
              width={28}
              height={28}
              className="size-7 object-contain"
            />
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight">
                A Collection
              </p>
              <p className="text-[11px] text-muted-foreground">Catalog Admin</p>
            </div>
          </div>

          <div className="flex-1 p-3">
            <AdminNavLinks pathname={pathname} />
          </div>

          <div className="space-y-3 border-t border-border p-3">
            <div className="rounded-lg bg-muted/40 px-3 py-2">
              <p className="text-[11px] font-medium text-muted-foreground">
                Signed in as
              </p>
              <p className="truncate text-xs font-medium text-foreground">
                {admin.email}
              </p>
            </div>

            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "w-full justify-between"
              )}
            >
              <span>Public Catalog</span>
              <ExternalLink className="size-3.5" />
            </Link>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="w-full justify-between text-muted-foreground hover:text-destructive"
            >
              <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
              <LogOut className="size-3.5" />
            </Button>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur-sm sm:px-6">
            <div className="flex items-center gap-3">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="md:hidden"
                      aria-label="Open admin menu"
                    />
                  }
                >
                  <Menu className="size-5" />
                </SheetTrigger>
                <SheetContent side="left" className="w-64 p-0">
                  <SheetHeader className="border-b border-border px-5 py-4">
                    <SheetTitle className="text-left text-sm">
                      A Collection Admin
                    </SheetTitle>
                  </SheetHeader>
                  <div className="flex flex-1 flex-col justify-between p-3">
                    <AdminNavLinks
                      pathname={pathname}
                      onNavigate={() => setMobileOpen(false)}
                    />
                    <div className="mt-6 space-y-2 border-t border-border pt-3">
                      <div className="rounded-lg bg-muted/40 px-3 py-2">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Signed in as
                        </p>
                        <p className="truncate text-xs font-medium text-foreground">
                          {admin.email}
                        </p>
                      </div>
                      <Link
                        href="/"
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "w-full justify-between"
                        )}
                      >
                        <span>Public Catalog</span>
                        <ExternalLink className="size-3.5" />
                      </Link>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isLoggingOut}
                        onClick={handleLogout}
                        className="w-full justify-between text-muted-foreground hover:text-destructive"
                      >
                        <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
                        <LogOut className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "md:hidden"
                )}
              >
                <span>Public Site</span>
                <ExternalLink className="size-3.5" />
              </Link>
              <Link
                href="/admin/products/new"
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                New Product
              </Link>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-6xl">{children}</div>
          </main>
        </div>
      </div>
    </AdminCatalogProvider>
  );
}
