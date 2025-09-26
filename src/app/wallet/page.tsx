'use client';

import { usePrivy, type WalletWithMetadata } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useExportWallet } from '@privy-io/react-auth/solana';
import { Connection, PublicKey, clusterApiUrl } from '@solana/web3.js';
import {
  RefreshCcw,
  ChevronDown,
  Download,
  Send,
  ArrowLeftRight,
  CreditCard,
} from 'lucide-react';

export default function WalletPage() {
  const { logout, ready, authenticated, user } = usePrivy();
  const { exportWallet } = useExportWallet();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [solLoading, setSolLoading] = useState<boolean>(false);
  const [solPriceUsd, setSolPriceUsd] = useState<number | null>(null);
  const [priceLoading, setPriceLoading] = useState<boolean>(false);
  const [expanded, setExpanded] = useState(false);

  // Privy example parity
  const isAuthenticated = ready && authenticated;
  const hasEmbeddedWallet = !!user?.linkedAccounts.find(
    (account): account is WalletWithMetadata =>
      account.type === 'wallet' &&
      account.walletClientType === 'privy' &&
      account.chainType === 'solana'
  );

  // Active Solana address (prefer Privy embedded wallet; otherwise any Solana wallet)
  const activeSolAddress = useMemo(() => {
    const acct = user?.linkedAccounts.find(
      (account): account is WalletWithMetadata =>
        account.type === 'wallet' &&
        account.walletClientType === 'privy' &&
        account.chainType === 'solana'
    );
    if (acct?.address) return acct.address;
    const anySol = user?.linkedAccounts.find(
      (account): account is WalletWithMetadata =>
        account.type === 'wallet' && account.chainType === 'solana'
    );
    return anySol?.address ?? '';
  }, [user]);

  // RPC endpoint used for balance fetch
  const rpcEndpoint = useMemo(
    () => process.env.NEXT_PUBLIC_SOLANA_RPC || clusterApiUrl('mainnet-beta'),
    []
  );

  const shortened = useMemo(() => {
    const addr = activeSolAddress || '0x9DC5E1F4A7B3C2D861a'; // fallback placeholder if not available
    return `${addr.slice(0, 8)}...${addr.slice(-4)}`;
  }, [activeSolAddress]);

  // Guard: if not authenticated once ready, redirect home
  useEffect(() => {
    if (ready && !authenticated) {
      router.replace('/');
    }
  }, [ready, authenticated, router]);

  // Balance fetcher (reused by effect and refresh button)
  const fetchBalance = useCallback(async () => {
    try {
      if (!isAuthenticated || !activeSolAddress) {
        setSolBalance(null);
        return;
      }
      setSolLoading(true);
      const connection = new Connection(rpcEndpoint, 'confirmed');
      const lamports = await connection.getBalance(
        new PublicKey(activeSolAddress)
      );
      setSolBalance(lamports / 1e9);
    } catch (err) {
      console.warn('[wallet] balance fetch failed', err);
      setSolBalance(null);
    } finally {
      setSolLoading(false);
    }
  }, [isAuthenticated, activeSolAddress, rpcEndpoint]);

  // Fetch live SOL balance when authenticated and we have an address
  useEffect(() => {
    fetchBalance();
    const id = setInterval(fetchBalance, 90_000); // poll every 90s
    return () => clearInterval(id);
  }, [fetchBalance]);

  // Fetch SOL -> USD price and poll every 3 minutes
  useEffect(() => {
    let cancelled = false;
    async function fetchPrice() {
      try {
        setPriceLoading(true);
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
        if (!cancelled) setPriceLoading(false);
      }
    }
    fetchPrice();
    const id = setInterval(fetchPrice, 180_000); // poll every 3min
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  // Loading state while Privy is initializing/auth status unknown
  if (!ready) {
    return (
      <div className='min-h-screen grid place-items-center font-sans'>
        <p className='text-sm text-gray-500'>Loading wallet…</p>
      </div>
    );
  }
  return (
    <div className='font-sans min-h-screen p-6'>
      <main className='w-full'>
        {/* Top-right compact wallet widget */}
        <div className='w-full flex justify-end'>
          <div
            className='w-full max-w-sm rounded-2xl border border-gray-200 bg-white text-black shadow-sm'
            onClick={() => setExpanded(!expanded)}
          >
            <div
              className='w-full flex items-center justify-between px-4 py-3 text-left'
              aria-expanded={expanded}
            >
              <div className='flex items-center gap-3 min-w-0'>
                <div className='size-10 rounded-full overflow-hidden bg-gradient-to-br from-lime-400 to-green-500 ring-1 ring-black/5 flex items-center justify-center'></div>
                <div className='flex flex-col min-w-0 text-left'>
                  <span className='text-sm font-medium truncate'>
                    {shortened}
                  </span>
                  <span className='text-xs text-gray-500 truncate'>Wallet</span>
                </div>
              </div>
              <div className='flex items-center justify-end gap-2'>
                <button
                  type='button'
                  onClick={(e) => {
                    e.stopPropagation();
                    fetchBalance();
                  }}
                  disabled={solLoading}
                  className='h-9 w-9 rounded-full border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 active:bg-gray-100 flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed'
                  aria-label='Refresh balance'
                  title='Refresh balance'
                >
                  <RefreshCcw className='h-4 w-4' />
                </button>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    expanded ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </div>

            {expanded && (
              <div className='pt-2'>
                <div className='border-t border-gray-200' />
                {/* Big balance */}
                <div className='px-4 py-4 text-center'>
                  <div className='text-4xl font-semibold tracking-tight'>
                    {solPriceUsd != null && solBalance != null
                      ? `$${(solBalance * solPriceUsd).toFixed(2)}`
                      : '—'}
                  </div>
                  <div className='mt-1 text-xs text-gray-500'>
                    {solBalance === null ? '—' : `${solBalance.toFixed(4)} SOL`}
                  </div>
                </div>

                {/* Actions grid */}
                <div className='px-4 pb-2 grid grid-cols-4 gap-2'>
                  <button
                    type='button'
                    className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-gray-200 py-3 hover:bg-gray-50'
                  >
                    <Download className='h-4 w-4' />
                    <span className='text-xs'>Receive</span>
                  </button>
                  <button
                    type='button'
                    className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-gray-200 py-3 hover:bg-gray-50'
                  >
                    <Send className='h-4 w-4' />
                    <span className='text-xs'>Send</span>
                  </button>
                  <button
                    type='button'
                    className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-gray-200 py-3 hover:bg-gray-50'
                  >
                    <ArrowLeftRight className='h-4 w-4' />
                    <span className='text-xs'>Swap</span>
                  </button>
                  <button
                    type='button'
                    className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-gray-200 py-3 hover:bg-gray-50'
                  >
                    <CreditCard className='h-4 w-4' />
                    <span className='text-xs'>Buy</span>
                  </button>
                </div>

                {/* Tokens list */}
                <div className='px-4 py-3'>
                  <div className='flex items-center justify-between text-sm mb-2'>
                    <div className='flex items-center gap-3'>
                      <div className='size-8 rounded-full bg-black/5 flex items-center justify-center'>
                        <span className='text-xs font-semibold'>SOL</span>
                      </div>
                      <div>
                        <div className='font-medium'>Solana</div>
                        <div className='text-xs text-gray-500'>
                          {solBalance === null
                            ? '— SOL'
                            : `${solBalance.toFixed(4)} SOL`}
                        </div>
                      </div>
                    </div>
                    <div className='text-right'>
                      <div className='font-medium'>
                        {solPriceUsd != null && solBalance != null
                          ? `$${(solBalance * solPriceUsd).toFixed(2)}`
                          : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Actions: export + logout */}
                  <div className='mt-3 flex items-center justify-center gap-3'>
                    <button
                      type='button'
                      onClick={async () => {
                        try {
                          setExporting(true);
                          await exportWallet();
                        } finally {
                          setExporting(false);
                        }
                      }}
                      disabled={
                        !isAuthenticated || !hasEmbeddedWallet || exporting
                      }
                      className='rounded-full border border-gray-300 transition-colors flex items-center justify-center bg-white text-black hover:bg-gray-50 font-medium text-sm h-10 px-4 disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {exporting ? 'Exporting…' : 'Export wallet'}
                    </button>
                    <button
                      type='button'
                      onClick={async () => {
                        try {
                          setSigningOut(true);
                          await logout();
                          router.push('/');
                        } finally {
                          setSigningOut(false);
                        }
                      }}
                      disabled={signingOut}
                      className='rounded-full border border-solid border-transparent transition-colors flex items-center justify-center bg-black text-white hover:bg-gray-800 active:bg-gray-900 font-medium text-sm h-10 px-4 disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {signingOut ? 'Signing out…' : 'Logout'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Helper: no Solana wallet detected */}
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
