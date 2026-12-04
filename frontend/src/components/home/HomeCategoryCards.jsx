import { Suspense } from "react";
import CategoryCards from "./CategoryCards";
import { getHomeCategories } from "./home-categories";

async function HomeCategoryResults() {
  let result;

  try {
    result = await getHomeCategories();
  } catch {
    result = { status: "error" };
  }

  return <CategoryCards result={result} />;
}

export default function HomeCategoryCards() {
  return (
    <Suspense fallback={<CategoryCards result={{ status: "loading" }} />}>
      <HomeCategoryResults />
    </Suspense>
  );
}
