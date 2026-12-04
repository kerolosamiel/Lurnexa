import { HomeProductSection } from "./FeaturedProducts";

const messages = {
  loading: "Loading new arrivals…",
  empty: "No new arrivals are available right now.",
  error: "New arrivals could not be loaded. Please try again later.",
  unavailable: "New arrivals are currently unavailable.",
};

export default function NewArrivals({ status, children }) {
  return (
    <HomeProductSection
      title="New arrivals"
      status={status}
      messages={messages}
    >
      {children}
    </HomeProductSection>
  );
}
