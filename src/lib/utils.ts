import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Cached USD formatter — avoids re-creating Intl.NumberFormat on every call. */
const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Formats a number as a USD currency string with no decimal places.
 * @example formatPrice(29875) // "$29,875"
 */
export function formatPrice(price: number): string {
  return usdFormatter.format(price);
}
