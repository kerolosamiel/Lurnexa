import { notFound } from "next/navigation";
import { Suspense } from "react";
import CategoryProducts from "@/components/category/CategoryProducts";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import { ProductGridSkeleton } from "@/components/ui/ProductGrid";
import { categories, findCategory } from "../categories";

export function generateStaticParams() {
  return categories.map(({ slug }) => ({ slug }));
}

export default async function CategoryPage({ params }) {
  const { slug } = await params;
  const category = findCategory(slug);
  if (!category) notFound();
  const { label } = category;

  return (
    <main className="mx-auto grid max-w-[128rem] gap-24px px-16px py-24px sm:px-24px sm:py-48px">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label }]} />
      <h1 className="text-36px font-semibold wrap-anywhere text-primary sm:text-44px">
        {label}
      </h1>
      {/* KE-038 is unavailable. Supply the full normalized listing when confirmed. */}
      <Suspense fallback={<ProductGridSkeleton columns={3} count={3} />}>
        <CategoryProducts key={slug} status="unavailable" />
      </Suspense>
    </main>
  );
}
