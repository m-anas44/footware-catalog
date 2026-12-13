import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CategoryForm } from "@/features/categories/components/category-form";

export default function NewCategoryPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/admin/categories"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to Categories
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">New Category</h1>
        <p className="text-sm text-muted-foreground">
          Create a footwear category and configure its public visibility.
        </p>
      </div>

      <CategoryForm />
    </div>
  );
}
