export function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function formatCents(cents: number): string {
  return fromCents(cents).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });
}

/**
 * Parses what a person types in an amount box ("5", "5.5", "$5.50", "1,000") into cents.
 * Returns null for anything that isn't a plain amount with at most two decimals.
 * Works on the string, not a float, so "0.29" is 29 cents and never 28.999.
 */
export function parseDollarsToCents(text: string): number | null {
  const cleaned = text.trim().replace(/^\$/, '').replace(/,/g, '');
  const match = /^(\d*)(?:\.(\d{0,2}))?$/.exec(cleaned);
  if (!match || (match[1] === '' && !match[2])) return null;
  const dollars = Number(match[1] || '0');
  const cents = Number((match[2] ?? '').padEnd(2, '0'));
  return dollars * 100 + cents;
}
