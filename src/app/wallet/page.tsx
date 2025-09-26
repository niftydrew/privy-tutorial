'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { clusterApiUrl } from '@solana/web3.js';
import { WalletHeader } from '@/components/wallet/WalletHeader';
import { ActionsGrid } from '@/components/wallet/ActionsGrid';
import { TokenRow } from '@/components/wallet/TokenRow';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatCompactAmount } from '@/lib/number';
import { useActiveSolAddress } from '@/hooks/useActiveSolAddress';
import { useOutsideClick } from '@/hooks/useOutsideClick';
import { useSolBalance } from '@/hooks/useSolBalance';
import { useSplToken } from '@/hooks/useSplToken';
import { useSolanaMeta, useCustomTokenMeta } from '@/hooks/useTokenMeta';
import { ReceiveModal } from '@/components/wallet/ReceiveModal';
import { WithdrawModal } from '@/components/wallet/WithdrawModal';

export default function WalletPage() {
  const { logout, ready, authenticated, user } = usePrivy();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cachedAddress, setCachedAddress] = useState<string | null>(null);
  const [showReceive, setShowReceive] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);

  const isAuthenticated = ready && authenticated;
  const { activeSolAddress, shortened } = useActiveSolAddress(user);
  // Cache the last known address to avoid visual flicker when logging out
  useEffect(() => {
    if (activeSolAddress) setCachedAddress(activeSolAddress);
  }, [activeSolAddress]);
  const displayShortened = useMemo(() => {
    const addr = cachedAddress || activeSolAddress || '';
    if (!addr) return shortened;
    return `${addr.slice(0, 8)}...${addr.slice(-4)}`;
  }, [cachedAddress, activeSolAddress, shortened]);
  const rpcEndpoint = useMemo(
    () => process.env.NEXT_PUBLIC_SOLANA_RPC || clusterApiUrl('mainnet-beta'),
    []
  );

  // Data hooks (manual refresh; no polling)
  const { symbol: solSymbol, icon: solIcon, usdPrice: solServerPrice, refresh: refreshSolMeta, loading: solMetaLoading } = useSolanaMeta({ enablePolling: false, initialFetch: false });
  const { solBalance, refresh: refreshSolBalance, loading: solBalanceLoading } = useSolBalance({
    isAuthenticated,
    address: activeSolAddress,
    rpcEndpoint,
    enablePolling: false,
    initialFetch: false,
  });
  const { address: splServerAddress, name: splServerName, symbol: splSymbol, icon: splLogo, usdPrice: splPriceUsd, refresh: refreshCustomMeta, loading: customMetaLoading } = useCustomTokenMeta({ enablePolling: false, initialFetch: false });
  const {
    balance: splBalance,
    loading: splLoading,
    name: splName,
    refresh: refreshSplBalance,
  } = useSplToken({
    isAuthenticated,
    ownerAddress: activeSolAddress,
    rpcEndpoint,
    mintAddress: splServerAddress || 'D2Ni4P2HLpBvLRfb72z9CRnXLoU23xfBiRVPDGiJpump',
    fetchMetadata: false,
    enablePolling: false,
    initialFetch: false,
  });

  // Manual refresh when expanding the wallet
  useEffect(() => {
    if (!expanded) return;
    // Refresh server prices/meta first
    refreshSolMeta();
    refreshCustomMeta();
    // Then refresh balances
    refreshSolBalance();
    refreshSplBalance();
  }, [expanded, refreshSolMeta, refreshCustomMeta, refreshSolBalance, refreshSplBalance]);

  // Redirect if unauthenticated when ready
  useEffect(() => {
    if (ready && !authenticated) {
      router.replace('/');
    }
  }, [ready, authenticated, router]);

  // Close when clicking outside
  useOutsideClick({
    ref: cardRef,
    enabled: expanded,
    onOutside: () => setExpanded(false),
  });

  // Loading gate
  if (!ready) {
    return (
      <div className='min-h-screen grid place-items-center font-sans'>
        <p className='text-sm text-gray-500'>Loading wallet…</p>
      </div>
    );
  }

  const solUsd =
    solServerPrice != null && solBalance != null
      ? solBalance * solServerPrice
      : 0;
  const customUsd =
    splPriceUsd != null && splBalance != null
      ? splBalance * splPriceUsd
      : 0;
  const totalUsd = solUsd + customUsd;
  // Show skeleton as soon as expanded, until both price and balance for tokens are available or any loading flag is true
  const totalsLoading = expanded && (
    solMetaLoading ||
    customMetaLoading ||
    solBalanceLoading ||
    splLoading ||
    solServerPrice == null ||
    splPriceUsd == null ||
    solBalance == null ||
    splBalance == null
  );

  return (
    <div className='font-sans min-h-screen p-6'>
      <main className='w-full'>
        <div className='w-full flex justify-end'>
          <div
            ref={cardRef}
            className='w-full max-w-sm rounded-2xl border border-gray-200 bg-white text-black shadow-sm'
          >
            <WalletHeader
              shortened={displayShortened}
              fullAddress={cachedAddress || activeSolAddress || null}
              signingOut={signingOut}
              onExpand={() => setExpanded((v) => !v)}
              onLogout={async () => {
                try {
                  setSigningOut(true);
                  await logout();
                  router.push('/');
                } finally {
                  setSigningOut(false);
                }
              }}
            />

            {expanded && (
              <div className='pt-2'>
                <div className='px-4 pt-4 pb-8 text-center'>
                  <div className='text-4xl font-semibold tracking-tight min-h-[44px]'>
                    {totalsLoading ? (
                      <div className='flex justify-center'>
                        <Skeleton className='h-8 w-32 rounded-xl' />
                      </div>
                    ) : (
                      `$${totalUsd.toFixed(2)}`
                    )}
                  </div>
                </div>

                <ActionsGrid
                  onReceive={() => setShowReceive(true)}
                  onWithdraw={() => setShowWithdraw(true)}
                />

                <div className='px-5 py-5'>
                  <TokenRow
                    logoUrl={splLogo || undefined}
                    name={splServerName || splName}
                    subtitle={
                      splBalance == null
                        ? '—'
                        : `${formatCompactAmount(splBalance, { maximumFractionDigits: 2 })}${splSymbol ? ` ${splSymbol}` : ''}`
                    }
                    amountValue={splBalance}
                    priceUsd={splPriceUsd}
                    loading={splLoading || customMetaLoading}
                  />

                  <TokenRow
                    logoUrl={solIcon || undefined}
                    name={'Solana'}
                    subtitle={
                      solBalance == null
                        ? `— ${solSymbol ?? 'SOL'}`
                        : `${formatCompactAmount(solBalance, { maximumFractionDigits: 2 })} ${solSymbol ?? 'SOL'}`
                    }
                    amountValue={solBalance ?? null}
                    priceUsd={solServerPrice}
                    loading={solMetaLoading || solBalanceLoading}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {isAuthenticated && !activeSolAddress && (
          <p className='mt-3 text-center text-xs text-amber-600'>
            No Solana wallet detected for this user. Sign in again to create an
            embedded wallet, or link a Solana wallet.
          </p>
        )}
      </main>
      {showReceive && (
        <ReceiveModal
          address={cachedAddress || activeSolAddress || null}
          onClose={() => setShowReceive(false)}
        />
      )}
      {showWithdraw && (
        <WithdrawModal
          rpcEndpoint={rpcEndpoint}
          fromAddress={cachedAddress || activeSolAddress || null}
          mintAddress={splServerAddress || 'D2Ni4P2HLpBvLRfb72z9CRnXLoU23xfBiRVPDGiJpump'}
          onClose={() => setShowWithdraw(false)}
          onSuccess={() => setShowWithdraw(false)}
        />
      )}
    </div>
  );
}
