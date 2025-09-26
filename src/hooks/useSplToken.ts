import { useCallback, useEffect, useMemo, useState } from 'react';
import { Connection, PublicKey, type ParsedAccountData } from '@solana/web3.js';

export function useSplToken(opts: {
  isAuthenticated: boolean;
  ownerAddress: string | undefined;
  rpcEndpoint: string;
  mintAddress: string;
  fetchMetadata?: boolean;
  enablePolling?: boolean;
  initialFetch?: boolean;
}) {
  const { isAuthenticated, ownerAddress, rpcEndpoint, mintAddress, fetchMetadata = true, enablePolling = true, initialFetch = true } = opts;
  const splMint = useMemo(() => new PublicKey(mintAddress), [mintAddress]);

  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState<string>('Custom Token');
  const [symbol, setSymbol] = useState<string>('');
  const [logo, setLogo] = useState<string | null>(null);
  const [priceUsd, setPriceUsd] = useState<number | null>(null);
  const [metaLoading, setMetaLoading] = useState<boolean>(false);

  // Balance
  const refresh = useCallback(async () => {
    try {
      if (!isAuthenticated || !ownerAddress) {
        setBalance(null);
        return;
      }
      setLoading(true);
      const connection = new Connection(rpcEndpoint, 'confirmed');
      const owner = new PublicKey(ownerAddress);
      const result = await connection.getParsedTokenAccountsByOwner(owner, { mint: splMint });
      let ui = 0;
      if (result.value.length > 0) {
        for (const { account } of result.value) {
          const data = account.data as ParsedAccountData;
          const parsed = (data as unknown as { parsed?: { info?: { tokenAmount?: { uiAmount?: number } } } }).parsed;
          const uiAmount = parsed?.info?.tokenAmount?.uiAmount;
          if (typeof uiAmount === 'number') ui += uiAmount;
        }
      }
      setBalance(ui);
    } catch {
      setBalance(null);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, ownerAddress, rpcEndpoint, splMint]);

  useEffect(() => {
    if (initialFetch) refresh();
    let id: ReturnType<typeof setInterval> | undefined;
    if (enablePolling) {
      id = setInterval(refresh, 180_000);
    }
    return () => {
      if (id) clearInterval(id);
    };
  }, [refresh, enablePolling, initialFetch]);

  // Metadata + price (optional)
  useEffect(() => {
    if (!fetchMetadata) return;
    let cancelled = false;
    async function fetchSplMeta() {
      try {
        setMetaLoading(true);
        const mintStr = splMint.toBase58();
        const metaRes = await fetch(`https://tokens.jup.ag/token/${mintStr}`);
        if (metaRes.ok) {
          const meta = await metaRes.json();
          if (!cancelled) {
            if (typeof meta?.name === 'string') setName(meta.name);
            if (typeof meta?.symbol === 'string') setSymbol(meta.symbol);
            if (typeof meta?.logoURI === 'string') setLogo(meta.logoURI);
          }
        }
        let priceValue: number | null = null;
        // Try Jupiter price by mint
        try {
          const priceRes = await fetch(`https://price.jup.ag/v6/price?ids=${mintStr}`);
          if (priceRes.ok) {
            const priceJson = await priceRes.json();
            const p = priceJson?.data?.[mintStr]?.price;
            if (typeof p === 'number') priceValue = p;
          }
        } catch {}
        // Try Jupiter price by symbol as a secondary attempt
        if (priceValue == null && symbol) {
          try {
            const sym = encodeURIComponent(symbol.toUpperCase());
            const priceRes2 = await fetch(`https://price.jup.ag/v6/price?ids=${sym}`);
            if (priceRes2.ok) {
              const priceJson2 = await priceRes2.json();
              const p2 = priceJson2?.data?.[symbol.toUpperCase()]?.price;
              if (typeof p2 === 'number') priceValue = p2;
            }
          } catch {}
        }
        if (!cancelled) setPriceUsd(priceValue);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setMetaLoading(false);
      }
    }
    fetchSplMeta();
    const id = setInterval(fetchSplMeta, 300_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [splMint, symbol, fetchMetadata]);

  return { balance, loading, name, symbol, logo, priceUsd, metaLoading, refresh };
}
