import { HugeiconsIcon } from '@hugeicons/react';
import {
  QrCodeIcon,
  SentIcon,
} from '@hugeicons/core-free-icons';

type ActionsGridProps = {
  onReceive?: () => void;
  onWithdraw?: () => void;
};

export function ActionsGrid({ onReceive, onWithdraw }: ActionsGridProps) {
  const base =
    'flex items-center justify-center gap-2 rounded-2xl py-4 bg-black text-white hover:bg-black/90';
  return (
    <div className='px-5 pb-5 grid grid-cols-2 gap-2'>
      <button
        type='button'
        className={base}
        onClick={onReceive}
      >
        <span>Receive</span>
        <HugeiconsIcon
          icon={QrCodeIcon}
          size={20}
        />
      </button>
      <button
        type='button'
        className={base}
        onClick={onWithdraw}
      >
        <span>Withdraw</span>
        <HugeiconsIcon
          icon={SentIcon}
          size={20}
        />
      </button>
    </div>
  );
}
