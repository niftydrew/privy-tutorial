import { useEffect, useMemo, useState } from 'react';
import { Connection, PublicKey, type ParsedAccountData } from '@solana/web3.js';

export function useSplToken(opts: {
  isAuthenticated: boolean;
  ownerAddress: string | undefined;
  rpcEndpoint: string;
  mintAddress: string;
  fetchMetadata?: boolean;
}) {
  const { isAuthenticated, ownerAddress, rpcEndpoint, mintAddress, fetchMetadata = true } = opts;
  const splMint = useMemo(() => new PublicKey(mintAddress), [mintAddress]);

  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState<string>('Custom Token');
  const [symbol, setSymbol] = useState<string>('');
  const [logo, setLogo] = useState<string | null>(null);
  const [priceUsd, setPriceUsd] = useState<number | null>(null);
  const [metaLoading, setMetaLoading] = useState<boolean>(false);

  // Balance
  useEffect(() => {
    let cancelled = false;
    async function fetchSpl() {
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
        if (!cancelled) setBalance(ui);
      } catch {
        if (!cancelled) setBalance(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchSpl();
    const id = setInterval(fetchSpl, 180_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [isAuthenticated, ownerAddress, rpcEndpoint, splMint]);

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
        try {
          const priceRes = await fetch(`https://price.jup.ag/v6/price?ids=${mintStr}`);
          if (priceRes.ok) {
            const priceJson = await priceRes.json();
            const p = priceJson?.data?.[mintStr]?.price;
            if (typeof p === 'number') priceValue = p;
          }
        } catch {}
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
        try {
          if (priceValue == null) {
            const metaAgain = await fetch(`https://tokens.jup.ag/token/${mintStr}`);
            if (metaAgain.ok) {
              const meta2 = await metaAgain.json();
              const cgId = meta2?.extensions?.coingeckoId;
              if (typeof cgId === 'string' && cgId.length > 0) {
                const cgRes = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(cgId)}&vs_currencies=usd`);
                if (cgRes.ok) {
                  const cgJson = await cgRes.json();
                  const p3 = cgJson?.[cgId]?.usd;
                  if (typeof p3 === 'number') priceValue = p3;
                }
              }
            }
          }
        } catch {}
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

  return { balance, loading, name, symbol, logo, priceUsd, metaLoading };
}
