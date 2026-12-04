"use client";

import { useId, useState } from "react";

function Star({ fill }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-block leading-none text-primary"
    >
      {fill === 1 ? "★" : "☆"}
      {fill > 0 && fill < 1 && (
        <span className="absolute inset-y-0 start-0 w-1/2 overflow-hidden">
          ★
        </span>
      )}
    </span>
  );
}

export default function RatingStars({
  className = "",
  defaultValue = 0,
  label = "Rating",
  max = 5,
  mode = "display",
  name,
  onChange,
  readOnly = false,
  reviewCount,
  value,
}) {
  const id = useId();
  const [selection, setSelection] = useState(defaultValue);
  const maximum = Number.isSafeInteger(max) && max > 0 ? max : 5;
  const input = mode === "input" && !readOnly;
  const rating = value ?? selection;
  const bounded = Number.isFinite(rating)
    ? Math.max(0, Math.min(maximum, rating))
    : 0;
  const selected = input ? Math.round(bounded) : Math.round(bounded * 2) / 2;
  const stars = Array.from({ length: maximum }, (_, index) => index + 1);

  if (input) {
    return (
      <fieldset className={`min-w-0 ${className}`}>
        <legend className="text-14px font-semibold">{label}</legend>
        <div className="flex flex-wrap gap-4px">
          {stars.map((star) => (
            <label key={star} className="cursor-pointer">
              <input
                className="peer sr-only"
                type="radio"
                name={name ?? id}
                value={star}
                aria-label={`${star} of ${maximum} stars`}
                checked={star === selected}
                onChange={() => {
                  if (value === undefined) setSelection(star);
                  onChange?.(star);
                }}
              />
              <span className="grid size-32px place-items-center rounded-md border border-transparent text-24px hover:bg-card peer-checked:border-primary peer-checked:bg-card peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
                <Star fill={star <= selected ? 1 : 0} />
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <span className={`inline-flex flex-wrap items-center gap-8px ${className}`}>
      <span
        role="img"
        aria-label={`${label}: ${selected} out of ${maximum} stars`}
        className="inline-flex flex-wrap gap-2px text-20px"
      >
        {stars.map((star) => (
          <Star key={star} fill={Math.min(1, selected - star + 1)} />
        ))}
      </span>
      {reviewCount != null && (
        <span className="text-14px">
          {reviewCount} {reviewCount === 1 ? "review" : "reviews"}
        </span>
      )}
    </span>
  );
}
