import { useEffect, useState } from 'react';

export function useSolPrice() {
  const [solPriceUsd, setSolPriceUsd] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function fetchPrice() {
      try {
        setLoading(true);
        const res = await fetch(
          'https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd'
        );
        if (!res.ok) throw new Error('price fetch failed');
        const json = await res.json();
        const price = json?.solana?.usd;
        if (typeof price === 'number' && !cancelled) {
          setSolPriceUsd(price);
        }
      } catch {
        if (!cancelled) setSolPriceUsd(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchPrice();
    const id = setInterval(fetchPrice, 180_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return { solPriceUsd, loading };
}
