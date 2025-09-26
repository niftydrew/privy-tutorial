import { Download, Send, ArrowLeftRight, CreditCard } from 'lucide-react';

export function ActionsGrid() {
  const base = 'flex flex-col items-center justify-center gap-2 rounded-2xl py-4 bg-black text-white hover:bg-black/90';
  return (
    <div className='px-5 pb-5 grid grid-cols-4 gap-2'>
      <button type='button' className={base}>
        <Download className='h-5 w-5' />
        <span className='text-xs'>Receive</span>
      </button>
      <button type='button' className={base}>
        <Send className='h-5 w-5' />
        <span className='text-xs'>Send</span>
      </button>
      <button type='button' className={base}>
        <ArrowLeftRight className='h-5 w-5' />
        <span className='text-xs'>Swap</span>
      </button>
      <button type='button' className={base}>
        <CreditCard className='h-5 w-5' />
        <span className='text-xs'>Buy</span>
      </button>
    </div>
  );
}
