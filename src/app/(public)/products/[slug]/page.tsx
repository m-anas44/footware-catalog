import { Suspense } from "react";
import { ProductDetailView } from "@/features/products/components/product-detail-view";

async function ProductDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetailView slug={slug} />;
}

export default function ProductDetailPage({
  params,
}: PageProps<"/products/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-muted-foreground sm:px-6 lg:px-8">
          Loading product...
        </div>
      }
    >
      <ProductDetailLoader params={params} />
    </Suspense>
  );
}
