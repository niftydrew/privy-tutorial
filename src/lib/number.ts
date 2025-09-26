export function formatCompactAmount(value: number, options?: { maximumFractionDigits?: number }) {
  const maxFrac = options?.maximumFractionDigits ?? 2;
  try {
    return new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: maxFrac,
    }).format(value);
  } catch {
    // Fallback if Intl is unavailable in some environment
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs >= 1_000_000_000) return sign + (abs / 1_000_000_000).toFixed(2) + 'B';
    if (abs >= 1_000_000) return sign + (abs / 1_000_000).toFixed(2) + 'M';
    if (abs >= 1_000) return sign + (abs / 1_000).toFixed(2) + 'K';
    return String(value);
  }
}
