import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProductForm } from "@/features/products/components/product-form";

export default function NewProductPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to Products
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">New Product</h1>
        <p className="text-sm text-muted-foreground">
          Add a new footwear product with images, pricing, colors, and sizes.
        </p>
      </div>

      <ProductForm />
    </div>
  );
}
