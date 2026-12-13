import { Suspense } from "react";
import { EditCategoryView } from "@/features/categories/components/edit-category-view";

async function EditCategoryLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditCategoryView id={id} />;
}

export default function EditCategoryPage({
  params,
}: PageProps<"/admin/categories/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-muted-foreground">
          Loading category...
        </div>
      }
    >
      <EditCategoryLoader params={params} />
    </Suspense>
  );
}
