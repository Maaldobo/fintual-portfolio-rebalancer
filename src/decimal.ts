import { Decimal } from "decimal.js";

// Start from library defaults even if the host changed exponent limits before import.
export const D = Decimal.clone({ defaults: true, precision: 80, rounding: Decimal.ROUND_HALF_EVEN });
const PLAIN_DECIMAL = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,8})?$/;

export function nonNegativeDecimal(value: string, label: string): Decimal {
  if (typeof value !== "string" || !PLAIN_DECIMAL.test(value)) {
    throw new Error(`${label} must be a plain decimal string: up to 12 integer and 8 fractional digits`);
  }
  return new D(value);
}

export function positivePrice(value: string): Decimal {
  const price = nonNegativeDecimal(value, "Price");
  if (price.isZero()) throw new Error("Price must be greater than zero");
  return price;
}

export function parseCash(value: string): Decimal {
  if (typeof value !== "string" || !/^(?:0|[1-9]\d{0,11})(?:\.\d{1,16})?$/.test(value)) {
    throw new Error("Invalid cash balance");
  }
  return new D(value);
}
