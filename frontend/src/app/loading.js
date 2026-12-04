import Spinner from "@/components/ui/Spinner";

export default function Loading() {
  return (
    <main className="storefront-state-page">
      <div className="storefront-state" role="status">
        <Spinner size="lg" label={null} />
        <p className="text-[1.6rem] font-semibold text-primary">
          Loading the storefront…
        </p>
      </div>
    </main>
  );
}
