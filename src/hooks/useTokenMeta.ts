import { useCallback, useEffect, useState } from 'react';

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

export function useSolanaMeta(opts?: { enablePolling?: boolean; initialFetch?: boolean }) {
  const enablePolling = opts?.enablePolling ?? true;
  const initialFetch = opts?.initialFetch ?? true;
  const [data, setData] = useState<TokenMeta>({ address: null, name: null, symbol: null, icon: null, usdPrice: null });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async () => {
    try {
      setLoading(true);
      const meta = await fetchMeta('/api/token/solana');
      setData(meta);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const wrapped = async () => {
      if (cancelled) return;
      await run();
    };
    if (initialFetch) wrapped();
    let id: ReturnType<typeof setInterval> | undefined;
    if (enablePolling) {
      id = setInterval(wrapped, 180_000);
    }
    return () => {
      cancelled = true;
      if (id) clearInterval(id);
    };
  }, [enablePolling, initialFetch, run]);

  return { ...data, loading, error, refresh: run };
}

export function useCustomTokenMeta(opts?: { enablePolling?: boolean; initialFetch?: boolean }) {
  const enablePolling = opts?.enablePolling ?? true;
  const initialFetch = opts?.initialFetch ?? true;
  const [data, setData] = useState<TokenMeta>({ address: null, name: null, symbol: null, icon: null, usdPrice: null });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async () => {
    try {
      setLoading(true);
      const meta = await fetchMeta('/api/token/custom');
      setData(meta);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const wrapped = async () => {
      if (cancelled) return;
      await run();
    };
    if (initialFetch) wrapped();
    let id: ReturnType<typeof setInterval> | undefined;
    if (enablePolling) {
      id = setInterval(wrapped, 180_000);
    }
    return () => {
      cancelled = true;
      if (id) clearInterval(id);
    };
  }, [enablePolling, initialFetch, run]);

  return { ...data, loading, error, refresh: run };
}
