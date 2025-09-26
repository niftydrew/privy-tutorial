import { useMemo } from 'react';
import type { WalletWithMetadata } from '@privy-io/react-auth';

function isWalletWithMetadata(a: unknown): a is WalletWithMetadata {
  if (typeof a !== 'object' || a === null) return false;
  const obj = a as Record<string, unknown>;
  return (
    obj['type'] === 'wallet' &&
    (obj['chainType'] === 'solana' || obj['chainType'] === 'ethereum' || obj['chainType'] === 'bitcoin') &&
    typeof obj['address'] === 'string'
  );
}

function isPrivySolWallet(a: unknown): a is WalletWithMetadata {
  if (!isWalletWithMetadata(a)) return false;
  const obj = a as WalletWithMetadata & { walletClientType?: unknown };
  return obj.chainType === 'solana' && obj.walletClientType === 'privy';
}

function isSolWallet(a: unknown): a is WalletWithMetadata {
  return isWalletWithMetadata(a) && (a as WalletWithMetadata).chainType === 'solana';
}

export function useActiveSolAddress(user?: { linkedAccounts?: unknown[] } | null) {
  const activeSolAddress = useMemo(() => {
    const acct = user?.linkedAccounts?.find(isPrivySolWallet);
    if (acct?.address) return acct.address;
    const anySol = user?.linkedAccounts?.find(isSolWallet);
    return anySol?.address ?? '';
  }, [user]);

  const shortened = useMemo(() => {
    const addr = activeSolAddress || '0x9DC5E1F4A7B3C2D861a';
    return `${addr.slice(0, 8)}...${addr.slice(-4)}`;
  }, [activeSolAddress]);

  const hasEmbeddedWallet = useMemo(() => {
    return !!user?.linkedAccounts?.find(isPrivySolWallet);
  }, [user]);

  return { activeSolAddress, shortened, hasEmbeddedWallet };
}
