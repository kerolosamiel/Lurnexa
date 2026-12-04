import { Suspense } from "react";
import BrandsStrip from "./BrandsStrip";
import { getHomeBrands } from "./home-brands";

async function HomeBrandResults() {
  let result;

  try {
    result = await getHomeBrands();
  } catch {
    result = { status: "error" };
  }

  return <BrandsStrip result={result} />;
}

export default function HomeBrandsStrip() {
  return (
    <Suspense fallback={<BrandsStrip result={{ status: "loading" }} />}>
      <HomeBrandResults />
    </Suspense>
  );
}
