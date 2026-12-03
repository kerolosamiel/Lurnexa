import { Suspense } from "react";
import NewArrivals from "./NewArrivals";
import { getHomeNewArrivals } from "./home-new-arrivals";

async function HomeNewArrivalResults() {
  let result;

  try {
    result = await getHomeNewArrivals();
  } catch {
    result = { status: "error" };
  }

  return <NewArrivals status={result.status} />;
}

export default function HomeNewArrivals() {
  return (
    <Suspense fallback={<NewArrivals status="loading" />}>
      <HomeNewArrivalResults />
    </Suspense>
  );
}
