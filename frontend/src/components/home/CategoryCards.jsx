import Image from "next/image";
import Link from "next/link";
import { useId } from "react";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";

const imageSizes =
  "(min-width: 1280px) 256px, (min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw";

export default function CategoryCards({ result }) {
  const headingId = useId();
  const { status, categories } = result;
  const hasCards = status === "ready" && categories.length === 4;

  return (
    <section aria-labelledby={headingId} className="grid min-w-0 gap-16px">
      <h2 id={headingId} className="text-30px font-semibold text-primary">
        Shop by category
      </h2>
      {hasCards ? (
        <ul
          role="list"
          className="grid grid-cols-1 gap-16px md:grid-cols-2 lg:grid-cols-4"
        >
          {categories.map(({ id, name, href, imageSrc }) => (
            <li key={id} className="min-w-0">
              <Card variant="outline" className="h-full hover:border-primary">
                <Link
                  href={href}
                  className="grid content-start gap-12px rounded-md text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-md bg-card">
                    <Image
                      src={imageSrc}
                      alt=""
                      fill
                      sizes={imageSizes}
                      className="object-cover"
                      unoptimized={
                        typeof imageSrc === "string" &&
                        imageSrc.startsWith("https://")
                      }
                    />
                  </span>
                  <h3 className="text-20px leading-snug font-semibold wrap-anywhere">
                    {name}
                  </h3>
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      ) : status === "loading" ? (
        <Card variant="outline">
          <p role="status" className="flex items-center gap-8px">
            <Spinner label="" size="sm" />
            Loading categories…
          </p>
        </Card>
      ) : (
        <Card variant="outline">
          <p>
            {status === "empty"
              ? "No categories are available yet."
              : status === "unavailable"
                ? "Category browsing is currently unavailable."
                : "Categories could not be loaded. Please try again later."}
          </p>
        </Card>
      )}
    </section>
  );
}
