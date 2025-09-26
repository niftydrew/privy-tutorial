'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { clusterApiUrl } from '@solana/web3.js';
import { WalletHeader } from '@/components/wallet/WalletHeader';
import { ActionsGrid } from '@/components/wallet/ActionsGrid';
import { TokenRow } from '@/components/wallet/TokenRow';
import { useActiveSolAddress } from '@/hooks/useActiveSolAddress';
import { useOutsideClick } from '@/hooks/useOutsideClick';
import { useSolBalance } from '@/hooks/useSolBalance';
import { useSplToken } from '@/hooks/useSplToken';
import { useSolanaMeta, useCustomTokenMeta } from '@/hooks/useTokenMeta';

export default function WalletPage() {
  const { logout, ready, authenticated, user } = usePrivy();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const isAuthenticated = ready && authenticated;
  const { activeSolAddress, shortened } = useActiveSolAddress(user);
  const rpcEndpoint = useMemo(
    () => process.env.NEXT_PUBLIC_SOLANA_RPC || clusterApiUrl('mainnet-beta'),
    []
  );

  // Data hooks
  const { symbol: solSymbol, icon: solIcon, usdPrice: solServerPrice } = useSolanaMeta();
  const { solBalance } = useSolBalance({
    isAuthenticated,
    address: activeSolAddress,
    rpcEndpoint,
  });
  const { address: splServerAddress, name: splServerName, symbol: splSymbol, icon: splLogo, usdPrice: splPriceUsd } = useCustomTokenMeta();
  const {
    balance: splBalance,
    loading: splLoading,
    name: splName,
  } = useSplToken({
    isAuthenticated,
    ownerAddress: activeSolAddress,
    rpcEndpoint,
    mintAddress: splServerAddress || 'D2Ni4P2HLpBvLRfb72z9CRnXLoU23xfBiRVPDGiJpump',
    fetchMetadata: false,
  });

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

  const totalUsd =
    solServerPrice != null && solBalance != null
      ? (solBalance * solServerPrice).toFixed(2)
      : null;

  return (
    <div className='font-sans min-h-screen p-6'>
      <main className='w-full'>
        <div className='w-full flex justify-end'>
          <div
            ref={cardRef}
            className='w-full max-w-sm rounded-2xl border border-gray-200 bg-white text-black shadow-sm'
          >
            <WalletHeader
              shortened={shortened}
              signingOut={signingOut}
              onExpand={() => !expanded && setExpanded(true)}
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
                  <div className='text-4xl font-semibold tracking-tight'>
                    {totalUsd ? `$${totalUsd}` : '—'}
                  </div>
                </div>

                <ActionsGrid />

                <div className='px-5 py-5'>
                  <TokenRow
                    logoUrl={splLogo || undefined}
                    name={splServerName || splName}
                    subtitle={
                      splLoading
                        ? 'Loading…'
                        : splBalance == null
                        ? '—'
                        : `${splBalance.toFixed(4)}${splSymbol ? ` ${splSymbol}` : ''}`
                    }
                    amountValue={splBalance}
                    priceUsd={splPriceUsd}
                  />

                  <TokenRow
                    logoUrl={solIcon || undefined}
                    name={'Solana'}
                    subtitle={
                      solBalance == null
                        ? `— ${solSymbol ?? 'SOL'}`
                        : `${solBalance.toFixed(4)} ${solSymbol ?? 'SOL'}`
                    }
                    amountValue={solBalance ?? null}
                    priceUsd={solServerPrice}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {!activeSolAddress && (
          <p className='mt-3 text-center text-xs text-amber-600'>
            No Solana wallet detected for this user. Sign in again to create an
            embedded wallet, or link a Solana wallet.
          </p>
        )}
      </main>
    </div>
  );
}
