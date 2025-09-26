import { useEffect, useState } from 'react';

export type TokenMeta = {
  address: string | null;
  name: string | null;
  symbol: string | null;
  icon: string | null;
  usdPrice: number | null;
};

async function fetchMeta(path: string): Promise<TokenMeta> {
  const res = await fetch(path, { next: { revalidate: 60 } });
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  const json = await res.json();
  return {
    address: typeof json?.address === 'string' ? json.address : null,
    name: json?.name ?? null,
    symbol: json?.symbol ?? null,
    icon: json?.icon ?? null,
    usdPrice: typeof json?.usdPrice === 'number' ? json.usdPrice : null,
  };
}

export function useSolanaMeta() {
  const [data, setData] = useState<TokenMeta>({ address: null, name: null, symbol: null, icon: null, usdPrice: null });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        setLoading(true);
        const meta = await fetchMeta('/api/token/solana');
        if (!cancelled) setData(meta);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    const id = setInterval(run, 180_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return { ...data, loading, error };
}

export function useCustomTokenMeta() {
  const [data, setData] = useState<TokenMeta>({ address: null, name: null, symbol: null, icon: null, usdPrice: null });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        setLoading(true);
        const meta = await fetchMeta('/api/token/custom');
        if (!cancelled) setData(meta);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    const id = setInterval(run, 180_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return { ...data, loading, error };
}
