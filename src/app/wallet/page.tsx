'use client';

import { usePrivy, type WalletWithMetadata } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useExportWallet } from '@privy-io/react-auth/solana';
import { Connection, PublicKey, clusterApiUrl, type ParsedAccountData } from '@solana/web3.js';
import {
  Download,
  Send,
  ArrowLeftRight,
  CreditCard,
} from 'lucide-react';
import Image from 'next/image';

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
  const cardRef = useRef<HTMLDivElement | null>(null);
  // SPL token (custom) balance state
  const [splBalance, setSplBalance] = useState<number | null>(null);
  const [splLoading, setSplLoading] = useState<boolean>(false);
  const splMint = useMemo(() => new PublicKey('D2Ni4P2HLpBvLRfb72z9CRnXLoU23xfBiRVPDGiJpump'), []);
  // SPL token metadata
  const [splName, setSplName] = useState<string>('Custom Token');
  const [splSymbol, setSplSymbol] = useState<string>('');
  const [splLogo, setSplLogo] = useState<string | null>(null);
  const [splPriceUsd, setSplPriceUsd] = useState<number | null>(null);
  const [splMetaLoading, setSplMetaLoading] = useState<boolean>(false);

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

  // Close when clicking outside the card (only if expanded)
  useEffect(() => {
    function handleDocumentMouseDown(e: MouseEvent) {
      if (!expanded) return;
      const el = cardRef.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) {
        setExpanded(false);
      }
    }
    document.addEventListener('mousedown', handleDocumentMouseDown);
    return () => document.removeEventListener('mousedown', handleDocumentMouseDown);
  }, [expanded]);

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

  // Fetch SPL token balance for the configured mint (type-safe, no 'any')
  useEffect(() => {
    let cancelled = false;
    async function fetchSpl() {
      try {
        if (!isAuthenticated || !activeSolAddress) {
          setSplBalance(null);
          return;
        }
        setSplLoading(true);
        const connection = new Connection(rpcEndpoint, 'confirmed');
        const owner = new PublicKey(activeSolAddress);
        const result = await connection.getParsedTokenAccountsByOwner(owner, { mint: splMint });
        let ui = 0;
        if (result.value.length > 0) {
          // Sum all accounts just in case user has multiple associated token accounts
          for (const { account } of result.value) {
            // Narrow account.data to ParsedAccountData and read the tokenAmount.uiAmount
            const data = account.data as ParsedAccountData;
            const parsed = (data as unknown as { parsed?: { info?: { tokenAmount?: { uiAmount?: number } } } }).parsed;
            const uiAmount = parsed?.info?.tokenAmount?.uiAmount;
            if (typeof uiAmount === 'number') ui += uiAmount;
          }
        }
        if (!cancelled) setSplBalance(ui);
      } catch {
        if (!cancelled) setSplBalance(null);
      } finally {
        if (!cancelled) setSplLoading(false);
      }
    }
    fetchSpl();
    const id = setInterval(fetchSpl, 180_000); // refresh every 3min
    return () => { cancelled = true; clearInterval(id); };
  }, [isAuthenticated, activeSolAddress, rpcEndpoint, splMint]);

  // Fetch SPL token metadata (name, symbol, logo) and price in USD
  useEffect(() => {
    let cancelled = false;
    async function fetchSplMeta() {
      try {
        setSplMetaLoading(true);
        const mintStr = splMint.toBase58();
        // Try Jupiter token metadata endpoint
        const metaRes = await fetch(`https://tokens.jup.ag/token/${mintStr}`);
        if (metaRes.ok) {
          const meta = await metaRes.json();
          if (!cancelled) {
            if (typeof meta?.name === 'string') setSplName(meta.name);
            if (typeof meta?.symbol === 'string') setSplSymbol(meta.symbol);
            if (typeof meta?.logoURI === 'string') setSplLogo(meta.logoURI);
          }
        }
        // Fetch price using Jupiter price API; fallback to symbol and Coingecko ID if available
        let priceValue: number | null = null;
        // Try mint first
        try {
          const priceRes = await fetch(`https://price.jup.ag/v6/price?ids=${mintStr}`);
          if (priceRes.ok) {
            const priceJson = await priceRes.json();
            const p = priceJson?.data?.[mintStr]?.price;
            if (typeof p === 'number') priceValue = p;
          }
        } catch {}
        // Try symbol if price by mint was not found
        if (priceValue == null && splSymbol) {
          try {
            const sym = encodeURIComponent(splSymbol.toUpperCase());
            const priceRes2 = await fetch(`https://price.jup.ag/v6/price?ids=${sym}`);
            if (priceRes2.ok) {
              const priceJson2 = await priceRes2.json();
              const p2 = priceJson2?.data?.[splSymbol.toUpperCase()]?.price;
              if (typeof p2 === 'number') priceValue = p2;
            }
          } catch {}
        }
        // Try Coingecko if extensions.coingeckoId exists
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
        if (!cancelled) setSplPriceUsd(priceValue);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setSplMetaLoading(false);
      }
    }
    fetchSplMeta();
    const id = setInterval(fetchSplMeta, 300_000); // refresh every 5min
    return () => { cancelled = true; clearInterval(id); };
  }, [splMint]);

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
            ref={cardRef}
            className='w-full max-w-sm rounded-2xl border border-gray-200 bg-white text-black shadow-sm'
          >
            <div
              className='w-full flex items-center justify-between p-5 text-left'
              aria-expanded={expanded}
              onClick={() => {
                if (!expanded) setExpanded(true);
              }}
            >
              <div className='flex items-center gap-3 min-w-0'>
                <div className='size-12 rounded-full overflow-hidden bg-gradient-to-br from-lime-400 to-green-500 ring-1 ring-black/5 flex items-center justify-center'></div>
                <div className='flex flex-col min-w-0 text-left'>
                  <span className='font-medium truncate'>{shortened}</span>
                  <span className=' text-gray-500 truncate'>Wallet</span>
                </div>
              </div>
              <div className='flex items-center justify-end gap-2'>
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

            {expanded && (
              <div className='pt-2'>
                <div className='' />
                {/* Big balance */}
                <div className='px-4 pt-4 pb-8 text-center'>
                  <div className='text-4xl font-semibold tracking-tight'>
                    {solPriceUsd != null && solBalance != null
                      ? `$${(solBalance * solPriceUsd).toFixed(2)}`
                      : '—'}
                  </div>
                </div>

                {/* Actions grid */}
                <div className='px-5 pb-5 grid grid-cols-4 gap-2'>
                  <button
                    type='button'
                    className='flex flex-col items-center justify-center gap-2 rounded-2xl py-4 bg-black text-white hover:bg-black/90'
                  >
                    <Download className='h-5 w-5' />
                    <span className='text-xs'>Receive</span>
                  </button>
                  <button
                    type='button'
                    className='flex flex-col items-center justify-center gap-2 rounded-2xl py-4 bg-black text-white hover:bg-black/90'
                  >
                    <Send className='h-5 w-5' />
                    <span className='text-xs'>Send</span>
                  </button>
                  <button
                    type='button'
                    className='flex flex-col items-center justify-center gap-2 rounded-2xl py-4 bg-black text-white hover:bg-black/90'
                  >
                    <ArrowLeftRight className='h-5 w-5' />
                    <span className='text-xs'>Swap</span>
                  </button>
                  <button
                    type='button'
                    className='flex flex-col items-center justify-center gap-2 rounded-2xl py-4 bg-black text-white hover:bg-black/90'
                  >
                    <CreditCard className='h-5 w-5' />
                    <span className='text-xs'>Buy</span>
                  </button>
                </div>

                {/* Tokens list */}
                <div className='px-5 py-5'>
                  <div className='flex items-center justify-between mb-2 p-4 bg-black/10 rounded-2xl'>
                    <div className='flex items-center gap-3'>
                      {splLogo ? (
                        <Image
                          src={splLogo}
                          alt={splName || 'Token'}
                          width={32}
                          height={32}
                          className='size-8 rounded-full object-cover ring-1 ring-black/10'
                        />
                      ) : (
                        <div className='size-8 rounded-full bg-black/10 ring-1 ring-black/10' />
                      )}
                      <div>
                        <div className='text-sm font-medium'>{splName}{splSymbol ? ` (${splSymbol})` : ''}</div>
                        <div className='text-sm text-gray-500 mt-[-4px]'>
                          {splLoading ? 'Loading…' : splBalance === null ? '—' : `${splBalance.toFixed(4)}`}
                        </div>
                      </div>
                    </div>
                    <div className='text-right'>
                      <div className='text-lg font-medium'>
                        {splPriceUsd != null && splBalance != null ? `$${(splBalance * splPriceUsd).toFixed(2)}` : '—'}
                      </div>
                    </div>
                  </div>
                  <div className='flex items-center justify-between mb-2 p-4 bg-black/10 rounded-2xl'>
                    <div className='flex items-center gap-3'>
                      <Image
                        src='https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/solana/info/logo.png'
                        alt='Solana'
                        width={32}
                        height={32}
                        className='size-8 rounded-full object-cover ring-1 ring-black/10'
                      />
                      <div>
                        <div className='text-sm font-medium'>Solana</div>
                        <div className='text-sm text-gray-500 mt-[-4px]'>
                          {solBalance === null
                            ? '— SOL'
                            : `${solBalance.toFixed(4)} SOL`}
                        </div>
                      </div>
                    </div>
                    <div className='text-right'>
                      <div className='text-lg font-medium'>
                        {solPriceUsd != null && solBalance != null
                          ? `$${(solBalance * solPriceUsd).toFixed(2)}`
                          : '—'}
                      </div>
                    </div>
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
