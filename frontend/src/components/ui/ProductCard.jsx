"use client";

import Image from "next/image";
import { Heart, ImageOff, Star } from "lucide-react";
import { useId, useRef, useState } from "react";
import Badge from "./Badge";
import Card from "./Card";
import Spinner from "./Spinner";

const focusStyles =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function resolveLocale(locale) {
  if (typeof locale !== "string") return "en";

  try {
    return Intl.getCanonicalLocales(locale)[0] ?? "en";
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return "en";
  }
}

function formatPrice(amount, currency, locale) {
  if (!Number.isFinite(amount) || amount < 0 || typeof currency !== "string") {
    return null;
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).format(amount);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return null;
  }
}

function ProductImage({ src, alt, sizes }) {
  const [failed, setFailed] = useState(false);
  const remote = typeof src === "string" && /^https:\/\//i.test(src);
  const valid =
    typeof src === "string" &&
    (/^\/[^/\\\s]/.test(src) || (remote && URL.canParse(src)));

  return (
    <div className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-md bg-card">
      {valid && !failed ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          unoptimized={remote}
          className="object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="grid justify-items-center gap-8px p-8px text-center text-14px">
          <ImageOff aria-hidden="true" className="size-24px" />
          <span>Image unavailable</span>
        </div>
      )}
    </div>
  );
}

function useProductAction() {
  const inFlight = useRef(false);
  const [feedback, setFeedback] = useState(null);

  async function run(action, messages) {
    if (inFlight.current) return;
    inFlight.current = true;
    setFeedback({ status: "pending", text: messages.pending });

    try {
      await action();
      setFeedback({ status: "success", text: messages.success });
    } catch {
      setFeedback({ status: "error", text: messages.error });
    } finally {
      inFlight.current = false;
    }
  }

  return { run, feedback, pending: feedback?.status === "pending" };
}

function ActionFeedback({ feedback }) {
  const isError = feedback?.status === "error";
  const showStatus = feedback != null && !isError;

  return (
    <>
      <p role="status" className={showStatus ? "text-14px" : "sr-only"}>
        {showStatus ? feedback.text : null}
      </p>
      <p
        role="alert"
        className={isError ? "text-14px font-semibold" : "sr-only"}
      >
        {isError ? feedback.text : null}
      </p>
    </>
  );
}

/**
 * Display props are normalized by the caller. Supply a stable React key when
 * rendering a list. Interactive parents own the product identity and use client
 * callbacks to update cart and wishlist state.
 *
 * @param {{
 *   name: string,
 *   brand?: string,
 *   imageSrc?: string,
 *   imageAlt?: string,
 *   imageSizes?: string,
 *   price?: number,
 *   currency?: string,
 *   locale?: string,
 *   rating?: number,
 *   inStock?: boolean,
 *   wishlisted?: boolean,
 *   headingAs?: "h2" | "h3" | "h4" | "h5" | "h6",
 *   onAddToCart?: () => void | Promise<void>,
 *   onWishlistChange?: (nextWishlisted: boolean) => void | Promise<void>,
 * }} props Price is in major currency units, with an ISO 4217 currency code.
 * Formatting falls back to English when the locale is invalid.
 * Rating is on a 0–5 scale. Only true inventory enables Add to Cart.
 * Image sources are approved root-relative paths or HTTPS URLs.
 * Callbacks return or resolve only after success and throw or reject on failure.
 * The wishlist callback must update the controlled wishlisted prop on success.
 */
export default function ProductCard({
  name,
  brand,
  imageSrc,
  imageAlt = name,
  imageSizes = "(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw",
  price,
  currency,
  locale = "en",
  rating,
  inStock,
  wishlisted = false,
  headingAs: Heading = "h3",
  onAddToCart,
  onWishlistChange,
}) {
  const headingId = useId();
  const inventoryId = useId();
  const cart = useProductAction();
  const wishlist = useProductAction();
  const displayLocale = resolveLocale(locale);
  const priceText = formatPrice(price, currency, displayLocale);
  const hasRating = Number.isFinite(rating) && rating >= 0 && rating <= 5;
  const ratingText = hasRating
    ? new Intl.NumberFormat(displayLocale, { maximumFractionDigits: 2 }).format(
        rating,
      )
    : null;

  return (
    <Card
      aria-labelledby={headingId}
      variant="outline"
      className="h-full grid-rows-[auto_1fr_auto]"
    >
      <ProductImage
        key={imageSrc}
        src={imageSrc}
        alt={imageAlt}
        sizes={imageSizes}
      />
      <div className="grid content-start justify-items-start gap-4px wrap-anywhere">
        <Heading
          id={headingId}
          className="text-20px font-semibold text-primary"
        >
          <bdi>{name}</bdi>
        </Heading>
        {brand?.trim() && (
          <p className="text-14px">
            <bdi>{brand}</bdi>
          </p>
        )}
        <p className="font-semibold">
          <bdi>{priceText ?? "Price unavailable"}</bdi>
        </p>
        {hasRating && (
          <p className="flex items-center gap-4px text-14px">
            <Star
              aria-hidden="true"
              className="size-16px shrink-0 fill-current"
            />
            <span className="sr-only">Rating: </span>
            <bdi>{ratingText} / 5</bdi>
          </p>
        )}
        {inStock === false ? (
          <Badge id={inventoryId} size="sm" variant="warning">
            Out of Stock
          </Badge>
        ) : inStock !== true ? (
          <p id={inventoryId} className="text-14px">
            Stock availability unknown
          </p>
        ) : null}
      </div>
      <div className="grid gap-8px">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-8px">
          <button
            type="button"
            disabled={inStock !== true || !onAddToCart}
            aria-describedby={inStock === true ? undefined : inventoryId}
            aria-disabled={cart.pending || undefined}
            aria-busy={cart.pending || undefined}
            className={`inline-flex min-h-48px items-center justify-center gap-4px rounded-md border border-transparent bg-primary px-8px py-4px text-14px font-semibold wrap-anywhere text-primary-foreground enabled:hover:underline disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-foreground aria-disabled:cursor-wait ${focusStyles}`}
            onClick={() =>
              cart.run(onAddToCart, {
                pending: "Adding to cart…",
                success: "Added to cart.",
                error: "Couldn’t add to cart. Try again.",
              })
            }
          >
            {cart.pending && (
              <Spinner className="text-primary-foreground" label="" size="sm" />
            )}
            {cart.pending ? "Adding…" : "Add to Cart"}
          </button>
          <button
            type="button"
            aria-label={`Wishlist for ${name}`}
            aria-pressed={wishlisted}
            aria-disabled={wishlist.pending || undefined}
            aria-busy={wishlist.pending || undefined}
            disabled={!onWishlistChange}
            className={`grid min-h-48px min-w-48px place-items-center rounded-md border border-primary bg-background text-primary enabled:hover:bg-card disabled:cursor-not-allowed disabled:border-border disabled:text-foreground aria-disabled:cursor-wait aria-pressed:bg-card ${focusStyles}`}
            onClick={() =>
              wishlist.run(() => onWishlistChange(!wishlisted), {
                pending: "Updating wishlist…",
                success: wishlisted
                  ? "Removed from wishlist."
                  : "Added to wishlist.",
                error: "Couldn’t update wishlist. Try again.",
              })
            }
          >
            {wishlist.pending ? (
              <Spinner label="" size="sm" />
            ) : (
              <Heart
                aria-hidden="true"
                className={`size-24px ${wishlisted ? "fill-current" : ""}`}
              />
            )}
          </button>
        </div>
        <ActionFeedback feedback={cart.feedback} />
        <ActionFeedback feedback={wishlist.feedback} />
      </div>
    </Card>
  );
}
