import { Suspense } from "react";
import { EditProductView } from "@/features/products/components/edit-product-view";

async function EditProductLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditProductView id={id} />;
}

export default function EditProductPage({
  params,
}: PageProps<"/admin/products/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-muted-foreground">
          Loading product...
        </div>
      }
    >
      <EditProductLoader params={params} />
    </Suspense>
  );
}
