
import { HugeiconsIcon } from '@hugeicons/react';
import { QrCodeIcon, SentIcon, ArrowLeftRightIcon, CreditCardIcon } from '@hugeicons/core-free-icons';

export function ActionsGrid() {
  const base = 'flex flex-col items-center justify-center gap-2 rounded-2xl py-4 bg-black text-white hover:bg-black/90';
  return (
    <div className='px-5 pb-5 grid grid-cols-4 gap-2'>
      <button
        type='button'
        className={base}
      >
        <HugeiconsIcon icon={QrCodeIcon} size={24} />
        <span className='text-xs'>Receive</span>
      </button>
      <button
        type='button'
        className={base}
      >
        <HugeiconsIcon icon={SentIcon} size={24} />
        <span className='text-xs'>Send</span>
      </button>
      <button
        type='button'
        className={base}
      >
        <HugeiconsIcon icon={ArrowLeftRightIcon} size={24} />
        <span className='text-xs'>Swap</span>
      </button>
      <button
        type='button'
        className={base}
      >
        <HugeiconsIcon icon={CreditCardIcon} size={24} />
        <span className='text-xs'>Buy</span>
      </button>
    </div>
  );
}
