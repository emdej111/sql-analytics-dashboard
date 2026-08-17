const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const fullCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const compactNumber = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export function formatCompactCurrency(value: number): string {
  return compactCurrency.format(value);
}

export function formatCurrency(value: number): string {
  return fullCurrency.format(value);
}

export function formatCompactNumber(value: number): string {
  return compactNumber.format(value);
}

export function formatMonthLabel(isoDate: string): string {
  // A date-only string is parsed as midnight UTC, so it has to be formatted in
  // UTC too. In local time, anyone west of UTC would see the previous month.
  return new Date(isoDate).toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
}
