import { Suspense } from "react";
import { CategoryDetailView } from "@/features/categories/components/category-detail-view";

async function CategoryDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CategoryDetailView slug={slug} />;
}

export default function CategoryPage({
  params,
}: PageProps<"/categories/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-muted-foreground sm:px-6 lg:px-8">
          Loading category...
        </div>
      }
    >
      <CategoryDetailLoader params={params} />
    </Suspense>
  );
}
