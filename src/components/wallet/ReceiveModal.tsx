"use client";

import { useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkSquare04Icon } from '@hugeicons/core-free-icons';

type ReceiveModalProps = {
  address: string | null;
  onClose: () => void;
};

export function ReceiveModal({ address, onClose }: ReceiveModalProps) {
  const [copied, setCopied] = useState(false);
  // Close on ESC
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const copy = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      // Briefly show confirmation, then close modal
      setTimeout(() => {
        onClose();
      }, 1400);
    } catch {
      // no-op
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white text-black shadow-xl p-6">
        <div className="flex items-start justify-between">
          <h2 className="text-lg font-semibold">Receive</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg px-2 py-1 text-gray-600 hover:bg-gray-100"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 grid gap-4 place-items-center" aria-live="polite">
          {copied ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-700 grid place-items-center">
                <HugeiconsIcon icon={CheckmarkSquare04Icon} size={40} />
              </div>
              <p className="text-sm font-medium text-emerald-700">Address copied</p>
            </div>
          ) : (
            <>
              {address ? (
                <div className="bg-white p-4 rounded-xl border border-gray-200">
                  <QRCode value={address} size={184} />
                </div>
              ) : (
                <p className="text-sm text-gray-600">No address available</p>
              )}

              <div className="w-full">
                <label className="text-xs text-gray-500">Your address</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    readOnly
                    value={address ?? ''}
                    className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={copy}
                    disabled={!address}
                    className="rounded-xl bg-black text-white px-3 py-2 text-sm disabled:opacity-50"
                  >
                    Copy
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
