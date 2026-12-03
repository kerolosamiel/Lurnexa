import Image from "next/image";
import Link from "next/link";
import { useId } from "react";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";

const imageSizes =
  "(min-width: 1280px) 200px, (min-width: 1024px) 17vw, (min-width: 768px) 25vw, 50vw";

const messages = {
  empty: "No brands are available right now.",
  error: "Brands could not be loaded. Please try again later.",
  unavailable: "Brand browsing is currently unavailable.",
};

export default function BrandsStrip({ result }) {
  const headingId = useId();
  const { status, brands } = result;

  return (
    <section aria-labelledby={headingId} className="grid min-w-0 gap-16px">
      <h2 id={headingId} className="text-30px font-semibold text-primary">
        Shop by brand
      </h2>
      {status === "ready" ? (
        <ul
          role="list"
          className="grid grid-cols-2 gap-12px md:grid-cols-4 lg:grid-cols-6"
        >
          {brands.map(({ id, name, href, logoSrc }) => (
            <li key={id} className="min-w-0">
              <Link
                href={href}
                className="grid min-h-[8rem] place-items-center rounded-lg border border-border bg-background p-12px hover:border-primary hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                <span className="relative block h-48px w-full">
                  <Image
                    src={logoSrc}
                    alt={name}
                    fill
                    sizes={imageSizes}
                    className="object-contain"
                    unoptimized={
                      typeof logoSrc === "string" &&
                      logoSrc.startsWith("https://")
                    }
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Card variant="outline">
          {status === "loading" ? (
            <p role="status" className="flex items-center gap-8px">
              <Spinner label="" size="sm" />
              Loading brands…
            </p>
          ) : (
            <p>{messages[status]}</p>
          )}
        </Card>
      )}
    </section>
  );
}
