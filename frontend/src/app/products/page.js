import { Suspense } from "react";
import CategoryProducts from "@/components/category/CategoryProducts";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import { ProductGridSkeleton } from "@/components/ui/ProductGrid";

export default function ProductsPage() {
  return (
    <main className="mx-auto grid max-w-[128rem] gap-24px px-16px py-24px sm:px-24px sm:py-48px">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "All Products" }]}
      />

      <h1 className="text-36px font-semibold wrap-anywhere text-primary sm:text-44px">
        All Products
      </h1>

      <Suspense fallback={<ProductGridSkeleton columns={3} count={3} />}>
        <CategoryProducts status="unavailable" />
      </Suspense>
    </main>
  );
}
