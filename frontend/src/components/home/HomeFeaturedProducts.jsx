import { Suspense } from "react";
import FeaturedProducts from "./FeaturedProducts";
import { getHomeFeaturedProducts } from "./home-featured-products";

async function HomeFeaturedProductResults() {
  let result;

  try {
    result = await getHomeFeaturedProducts();
  } catch {
    result = { status: "error" };
  }

  return <FeaturedProducts status={result.status} />;
}

export default function HomeFeaturedProducts() {
  return (
    <Suspense fallback={<FeaturedProducts status="loading" />}>
      <HomeFeaturedProductResults />
    </Suspense>
  );
}
