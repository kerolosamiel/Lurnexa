"use client";

import { useState } from "react";
import Button from "./Button";

export default function QuantitySelector({
  className = "",
  defaultValue,
  disabled = false,
  label = "Quantity",
  max = Number.MAX_SAFE_INTEGER,
  min = 1,
  onChange,
  step = 1,
  value,
}) {
  const [stored, setStored] = useState(defaultValue);
  const lower = Number.isSafeInteger(min) && min >= 0 ? min : 1;
  const upper = Number.isSafeInteger(max)
    ? Math.max(max, lower)
    : Number.MAX_SAFE_INTEGER;
  const increment = Number.isSafeInteger(step) && step > 0 ? step : 1;
  const last = lower + Math.floor((upper - lower) / increment) * increment;
  const requested = value ?? stored ?? lower;
  const bounded = Number.isFinite(requested)
    ? Math.max(lower, Math.min(last, requested))
    : lower;
  const quantity =
    lower + Math.floor((bounded - lower) / increment) * increment;

  function change(next) {
    if (value === undefined) setStored(next);
    onChange?.(next);
  }

  return (
    <div
      role="group"
      aria-label={label}
      className={`inline-flex max-w-full flex-wrap items-center gap-8px ${className}`}
    >
      <Button
        variant="outline"
        size="sm"
        aria-label={`Decrease ${label}`}
        disabled={disabled || quantity <= lower}
        onClick={() => change(quantity - increment)}
      >
        <span aria-hidden="true">−</span>
      </Button>
      <output className="min-w-32px text-center text-16px tabular-nums">
        {quantity}
      </output>
      <Button
        variant="outline"
        size="sm"
        aria-label={`Increase ${label}`}
        disabled={disabled || quantity >= last}
        onClick={() => change(quantity + increment)}
      >
        <span aria-hidden="true">+</span>
      </Button>
    </div>
  );
}
