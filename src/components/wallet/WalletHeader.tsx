import { useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import { gradientFromString } from '@/lib/color';

export function WalletHeader(props: {
  shortened: string;
  fullAddress?: string | null;
  onLogout: () => Promise<void> | void;
  signingOut: boolean;
  onExpand: () => void;
}) {
  const { shortened, fullAddress, onLogout, signingOut, onExpand } = props;
  const [copied, setCopied] = useState(false);

  async function handleCopy(e: React.MouseEvent) {
    e.stopPropagation();
    if (!fullAddress) return;
    try {
      await navigator.clipboard.writeText(fullAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // noop
    }
  }

  const gradient = useMemo(() => gradientFromString(fullAddress ?? undefined), [fullAddress]);

  return (
    <div className='w-full flex items-center justify-between p-5 text-left' aria-expanded onClick={onExpand}>
      <div className='flex items-center gap-3 min-w-0'>
        <div
          className='size-12 rounded-full overflow-hidden ring-1 ring-black/5 flex items-center justify-center'
          style={{ backgroundImage: gradient.css }}
          aria-hidden='true'
        />
        <div className='flex flex-col min-w-0 text-left'>
          <button
            type='button'
            onClick={handleCopy}
            className='group font-medium truncate text-left cursor-pointer inline-flex items-center gap-1 text-gray-900 hover:text-gray-500'
            title={fullAddress ? `Copy ${fullAddress}` : 'Copy address'}
          >
            <span className='truncate'>{copied ? 'Copied!' : shortened}</span>
            <Copy className='h-4 w-4 text-gray-400 group-hover:text-gray-500' aria-hidden='true' />
          </button>
          <span className='text-gray-500 truncate cursor-default select-none'>Wallet</span>
        </div>
      </div>
      <div className='flex items-center justify-end gap-2'>
        <button
          type='button'
          onClick={onLogout}
          disabled={signingOut}
          className='rounded-full border border-solid border-transparent transition-colors flex items-center justify-center bg-black text-white hover:bg-gray-800 active:bg-gray-900 font-medium text-sm h-10 px-4 disabled:opacity-60 disabled:cursor-not-allowed'
        >
          {signingOut ? 'Signing out…' : 'Logout'}
        </button>
      </div>
    </div>
  );
}
