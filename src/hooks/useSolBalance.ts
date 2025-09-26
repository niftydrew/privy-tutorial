import { useCallback, useEffect, useState } from 'react';
import { Connection, PublicKey } from '@solana/web3.js';

export function useSolBalance(opts: {
  isAuthenticated: boolean;
  address: string | undefined;
  rpcEndpoint: string;
}) {
  const { isAuthenticated, address, rpcEndpoint } = opts;
  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchBalance = useCallback(async () => {
    try {
      if (!isAuthenticated || !address) {
        setSolBalance(null);
        return;
      }
      setLoading(true);
      const connection = new Connection(rpcEndpoint, 'confirmed');
      const lamports = await connection.getBalance(new PublicKey(address));
      setSolBalance(lamports / 1e9);
    } catch (err) {
      console.warn('[wallet] balance fetch failed', err);
      setSolBalance(null);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, address, rpcEndpoint]);

  useEffect(() => {
    fetchBalance();
    const id = setInterval(fetchBalance, 90_000);
    return () => clearInterval(id);
  }, [fetchBalance]);

  return { solBalance, loading, refresh: fetchBalance };
}
