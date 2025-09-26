"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Connection, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import { useSignAndSendTransaction, useWallets } from '@privy-io/react-auth/solana';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkSquare04Icon, SentIcon } from '@hugeicons/core-free-icons';

export type SendModalProps = {
  rpcEndpoint: string;
  fromAddress: string | null;
  onClose: () => void;
  onSuccess?: (signature: string) => void;
};

function toChainId(endpoint: string): 'solana:mainnet' | 'solana:devnet' | 'solana:testnet' | undefined {
  if (/mainnet/i.test(endpoint)) return 'solana:mainnet';
  if (/devnet/i.test(endpoint)) return 'solana:devnet';
  if (/testnet/i.test(endpoint)) return 'solana:testnet';
  return undefined;
}

export function SendModal({ rpcEndpoint, fromAddress, onClose, onSuccess }: SendModalProps) {
  const { wallets } = useWallets();
  const { signAndSendTransaction } = useSignAndSendTransaction();
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneSig, setDoneSig] = useState<string | null>(null);

  const chain = useMemo(() => toChainId(rpcEndpoint), [rpcEndpoint]);

  // Close on ESC
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const selectedWallet = useMemo(() => {
    if (!fromAddress) return undefined;
    return wallets.find((w) => w.address === fromAddress);
  }, [wallets, fromAddress]);

  const onSubmit = useCallback(async () => {
    setError(null);
    if (!selectedWallet) {
      setError('No wallet available.');
      return;
    }
    if (!fromAddress) {
      setError('Missing from address.');
      return;
    }
    let toKey: PublicKey;
    try {
      toKey = new PublicKey(to.trim());
    } catch {
      setError('Invalid recipient address.');
      return;
    }
    const sol = Number(amount);
    if (!isFinite(sol) || sol <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }

    try {
      setSubmitting(true);
      const connection = new Connection(rpcEndpoint, 'confirmed');
      const fromKey = new PublicKey(fromAddress);

      const tx = new Transaction();
      tx.add(
        SystemProgram.transfer({
          fromPubkey: fromKey,
          toPubkey: toKey,
          lamports: Math.round(sol * LAMPORTS_PER_SOL),
        })
      );
      const { blockhash } = await connection.getLatestBlockhash('finalized');
      tx.recentBlockhash = blockhash;
      tx.feePayer = fromKey;

      const serialized = tx.serialize({ requireAllSignatures: false, verifySignatures: false });

      const res = await signAndSendTransaction({
        transaction: serialized,
        wallet: selectedWallet,
        chain,
      });

      const sig = Buffer.from(res.signature).toString('base64');
      setDoneSig(sig);
      onSuccess?.(sig);
    } catch (e) {
      const msg = (e as { message?: string } | undefined)?.message || 'Failed to send transaction.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }, [amount, chain, fromAddress, onSuccess, rpcEndpoint, selectedWallet, signAndSendTransaction, to]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white text-black shadow-xl p-6">
        <div className="flex items-start justify-between">
          <h2 className="text-lg font-semibold">Send</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 py-1 text-gray-600 hover:bg-gray-100">✕</button>
        </div>

        {doneSig ? (
          <div className="mt-6 grid gap-3 place-items-center">
            <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-700 grid place-items-center">
              <HugeiconsIcon icon={CheckmarkSquare04Icon} size={40} />
            </div>
            <p className="text-sm font-medium text-emerald-700">Sent successfully</p>
            <button
              className="mt-1 rounded-xl bg-black text-white px-3 py-2 text-sm"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        ) : (
          <div className="mt-4 grid gap-4">
            <div className="flex items-center gap-2 p-3 rounded-xl border border-gray-200 bg-gray-50">
              <HugeiconsIcon icon={SentIcon} size={18} />
              <p className="text-xs text-gray-600">Send SOL from your active wallet</p>
            </div>

            <div>
              <label className="text-xs text-gray-500">Recipient</label>
              <input
                placeholder="Solana address"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-gray-500">Amount (SOL)</label>
              <input
                placeholder="0.00"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
              />
            </div>

            {error && (
              <p className="text-xs text-rose-600">{error}</p>
            )}

            <button
              type="button"
              onClick={onSubmit}
              disabled={submitting || !selectedWallet}
              className="rounded-xl bg-black text-white px-3 py-2 text-sm disabled:opacity-50"
            >
              {submitting ? 'Sending…' : 'Send SOL'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
