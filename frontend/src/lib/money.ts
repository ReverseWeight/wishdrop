const euroFormat = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });

// Prices travel as integer cents: no rounding problems with floats.
export function formatEuro(cents: number) {
  return euroFormat.format(cents / 100);
}

// "14,99" or "14.99" -> 1499. Returns null if the text is not a valid price.
export function parseEuro(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized) * 100);
  return cents > 0 ? cents : null;
}

export function isBelowTarget(item: { priceCents: number | null; targetPriceCents: number }) {
  return item.priceCents !== null && item.priceCents <= item.targetPriceCents;
}
