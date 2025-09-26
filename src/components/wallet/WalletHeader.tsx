export function WalletHeader(props: {
  shortened: string;
  onLogout: () => Promise<void> | void;
  signingOut: boolean;
  onExpand: () => void;
}) {
  const { shortened, onLogout, signingOut, onExpand } = props;
  return (
    <div className='w-full flex items-center justify-between p-5 text-left' aria-expanded onClick={onExpand}>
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
