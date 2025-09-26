'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import {
  getAssociatedTokenAddress,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getMint,
} from '@solana/spl-token';
import { useSignAndSendTransaction, useWallets } from '@privy-io/react-auth/solana';

import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkSquare04Icon, SentIcon } from '@hugeicons/core-free-icons';

export type WithdrawModalProps = {
  rpcEndpoint: string;
  fromAddress: string | null;
  mintAddress: string; // SPL Token mint to withdraw
  onClose: () => void;
  onSuccess?: (signature: string) => void;
};

export function WithdrawModal({
  rpcEndpoint,
  fromAddress,
  mintAddress,
  onClose,
  onSuccess,
}: WithdrawModalProps) {
  const { wallets } = useWallets();
  const { signAndSendTransaction } = useSignAndSendTransaction();
  const [to, setTo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneSig, setDoneSig] = useState<string | null>(null);
  const [decimals, setDecimals] = useState<number | null>(null);
  const [rawBalance, setRawBalance] = useState<bigint | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    (async () => {
      try {
        if (!fromAddress || !mintAddress) return;
        const conn = new Connection(rpcEndpoint, 'confirmed');
        const mint = new PublicKey(mintAddress);
        const owner = new PublicKey(fromAddress);
        const mintData = await getMint(conn, mint);
        setDecimals(mintData.decimals);
        const ata = await getAssociatedTokenAddress(mint, owner);
        const bal = await conn.getTokenAccountBalance(ata).catch(() => null);
        setRawBalance(bal?.value ? BigInt(bal.value.amount) : BigInt(0));
      } catch {
        // ignore
      }
    })();
  }, [fromAddress, mintAddress, rpcEndpoint]);

  const selectedWallet = useMemo(() => {
    if (!fromAddress) return undefined;
    return wallets.find((w) => w.address === fromAddress);
  }, [wallets, fromAddress]);

  const onSubmit = useCallback(async () => {
    setError(null);
    if (!selectedWallet) return setError('No wallet available.');
    if (!fromAddress) return setError('Missing from address.');
    if (!mintAddress) return setError('Missing token mint.');
    let toKey: PublicKey;
    try {
      toKey = new PublicKey(to.trim());
    } catch {
      return setError('Invalid recipient address.');
    }
    if (rawBalance == null || rawBalance === BigInt(0)) return setError('Nothing to withdraw.');
    if (decimals == null) return setError('Token metadata not ready.');

    try {
      setSubmitting(true);
      const connection = new Connection(rpcEndpoint, 'confirmed');
      const fromKey = new PublicKey(fromAddress);
      const mintKey = new PublicKey(mintAddress);

      const fromAta = await getAssociatedTokenAddress(mintKey, fromKey);
      const toAta = await getAssociatedTokenAddress(mintKey, toKey);

      const tx = new Transaction();
      tx.add(
        createAssociatedTokenAccountIdempotentInstruction(
          fromKey,
          toAta,
          toKey,
          mintKey
        )
      );
      tx.add(
        createTransferCheckedInstruction(
          fromAta,
          mintKey,
          toAta,
          fromKey,
          rawBalance,
          decimals
        )
      );
      const { blockhash } = await connection.getLatestBlockhash('finalized');
      tx.recentBlockhash = blockhash;
      tx.feePayer = fromKey;

      const serialized = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
      const chain = /devnet/i.test(rpcEndpoint)
        ? 'solana:devnet'
        : /testnet/i.test(rpcEndpoint)
        ? 'solana:testnet'
        : 'solana:mainnet';
      const res = await signAndSendTransaction({
        transaction: new Uint8Array(serialized),
        wallet: selectedWallet,
        chain,
      });
      const sig = Buffer.from(res.signature).toString('base64');
      setDoneSig(sig);
      onSuccess?.(sig);
    } catch (e) {
      const msg = (e as { message?: string } | undefined)?.message || 'Failed to withdraw.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }, [decimals, fromAddress, mintAddress, onSuccess, rawBalance, rpcEndpoint, selectedWallet, signAndSendTransaction, to]);

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center'>
      <div className='absolute inset-0 bg-black/50' onClick={onClose} />
      <div className='relative z-10 w-full max-w-sm rounded-2xl bg-white text-black shadow-xl p-6'>
        <div className='flex items-start justify-between'>
          <h2 className='text-lg font-semibold'>Withdraw</h2>
          <button onClick={onClose} aria-label='Close' className='rounded-lg px-2 py-1 text-gray-600 hover:bg-gray-100'>
            ✕
          </button>
        </div>

        {doneSig ? (
          <div className='mt-6 grid gap-3 place-items-center'>
            <div className='h-16 w-16 rounded-full bg-emerald-100 text-emerald-700 grid place-items-center'>
              <HugeiconsIcon icon={CheckmarkSquare04Icon} size={40} />
            </div>
            <p className='text-sm font-medium text-emerald-700'>Withdrawal submitted</p>
            <button className='mt-1 rounded-xl bg-black text-white px-3 py-2 text-sm' onClick={onClose}>
              Close
            </button>
          </div>
        ) : (
          <div className='mt-4 grid gap-4'>
            <div className='flex items-center gap-2 p-3 rounded-xl border border-gray-200 bg-gray-50'>
              <HugeiconsIcon icon={SentIcon} size={18} />
              <p className='text-xs text-gray-600'>Withdraw full balance of this token</p>
            </div>

            <div>
              <label className='text-xs text-gray-500'>Recipient</label>
              <input
                placeholder='Solana address'
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className='mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm'
              />
            </div>

            {error && <p className='text-xs text-rose-600'>{error}</p>}

            <button
              type='button'
              onClick={onSubmit}
              disabled={submitting || !selectedWallet}
              className='rounded-xl bg-black text-white px-3 py-2 text-sm disabled:opacity-50'
            >
              {submitting ? 'Withdrawing…' : 'Withdraw'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
