/** What a payment page's heading says it pays for: a life membership, or the years in order. */
export type PayTitle =
  | { key: "payTitleLifetime"; values: { year: number } }
  | { key: "payTitleYears"; values: { years: string } }
  | { key: "payTitle"; values: Record<string, never> };

export function payTitle(items: { year: number; lifetime: boolean }[], locale: string): PayTitle {
  const lifetime = items.find((item) => item.lifetime);

  if (lifetime) {
    return { key: "payTitleLifetime", values: { year: lifetime.year } };
  }

  // A family request has one membership for each person, all for the same year
  const years = [...new Set(items.map((item) => item.year))].sort((a, b) => a - b);

  return years.length === 0
    ? { key: "payTitle", values: {} }
    : {
        key: "payTitleYears",
        values: { years: new Intl.ListFormat(locale, { type: "conjunction" }).format(years.map(String)) },
      };
}
