import { Suspense } from "react";
import { PublicHeader } from "@/components/shared/public-header";
import { PublicFooter } from "@/components/shared/public-footer";
import { PublicCatalogProvider } from "@/features/products/components/public-catalog-provider";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <PublicCatalogProvider>
      <div className="flex min-h-screen flex-col">
        <Suspense
          fallback={
            <div className="h-16 border-b border-border/80 bg-background" />
          }
        >
          <PublicHeader />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Suspense fallback={null}>
          <PublicFooter />
        </Suspense>
      </div>
    </PublicCatalogProvider>
  );
}
