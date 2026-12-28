"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@bloomper/fgv-web-ui/ui/select";
import { cn } from "@bloomper/fgv-web-ui/utils";

/** The years around this one, newest first, for picking a year. */
export function yearRange(from: number, to: number): number[] {
  const years: number[] = [];

  for (let year = Math.max(from, to); year >= Math.min(from, to); year--) {
    years.push(year);
  }
  return years;
}

/**
 * A year picked from a list rather than typed. `emptyLabel` adds a choice for no year, whose value is null.
 */
export function YearSelect({
  id,
  value,
  years,
  onChange,
  label,
  emptyLabel,
  disabled,
  className,
}: {
  id?: string;
  value: number | null;
  years: number[];
  onChange: (year: number | null) => void;
  /** The accessible name, when no label points at the select */
  label?: string;
  emptyLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  // A year outside the list (an old fee, a bookmarked address) is still shown and kept
  const shown = value === null || years.includes(value) ? years : [...years, value].sort((a, b) => b - a);
  const items = [
    ...(emptyLabel ? [{ value: "", label: emptyLabel }] : []),
    ...shown.map((year) => ({ value: String(year), label: String(year) })),
  ];

  // One box around the trigger and Base UI's hidden input, so `space-y-*` in a labelled field doesn't put its gap
  // below the trigger (Tailwind 4 spaces every child but the last) and lift it out of line with the fields beside it
  return (
    <div>
      <Select
        items={items}
        value={value === null ? "" : String(value)}
        onValueChange={(next) => onChange(next ? Number(next) : null)}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          aria-label={label}
          className={cn("w-28", className)}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem
              key={item.value}
              value={item.value}
            >
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
