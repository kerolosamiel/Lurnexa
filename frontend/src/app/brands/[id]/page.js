import { Suspense } from "react";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import ProductGrid, { ProductGridSkeleton } from "@/components/ui/ProductGrid";
import { getBrandProducts } from "./brand-products";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const brand = await getBrandProducts(id).catch(() => undefined);
  const title = brand?.name ?? "Brand products";

  return {
    title,
    description: brand
      ? `Browse ${title} products at Lurnexa Dental Store.`
      : "Browse brand products at Lurnexa Dental Store.",
  };
}

async function BrandListing({ params }) {
  const { id } = await params;
  const brand = await getBrandProducts(id).catch(() => undefined);
  if (brand === null) notFound();
  const title = brand?.name ?? "Brand products";

  return (
    <>
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: title }]} />
      <h1 className="text-36px font-semibold wrap-anywhere text-primary sm:text-44px">
        {title}
      </h1>
      <ProductGrid
        products={brand?.products}
        status={brand ? "ready" : "error"}
      />
    </>
  );
}

export default function BrandPage({ params }) {
  return (
    <main className="mx-auto grid max-w-[128rem] gap-24px px-16px py-24px sm:px-24px sm:py-48px">
      <Suspense fallback={<ProductGridSkeleton />}>
        <BrandListing params={params} />
      </Suspense>
    </main>
  );
}
