'use client';

import Image from 'next/image';
import { usePrivy } from '@privy-io/react-auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Home() {
  const { login, ready, authenticated } = usePrivy();
  const router = useRouter();

  useEffect(() => {
    if (authenticated) {
      router.push('/wallet');
    }
  }, [authenticated, router]);
  return (
    <div className='font-sans grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20'>
      <main className='flex flex-col gap-[32px] row-start-2 items-center sm:items-start'>
        <div className='flex gap-4 items-center flex-col sm:flex-row'>
          <button
            onClick={() => login()}
            disabled={!ready}
            className='rounded-full border border-solid border-transparent transition-colors flex items-center justify-center bg-foreground text-background gap-2 hover:bg-[#383838] dark:hover:bg-[#ccc] font-medium text-base sm:text-lg h-10 sm:h-14 px-4 sm:px-6 sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed'
          >
            {ready
              ? authenticated
                ? 'Continue'
                : 'Sign in with Privy'
              : 'Loading...'}
            <Image
              className='dark:invert'
              src='/vercel.svg'
              alt='Vercel logomark'
              width={16}
              height={16}
            />
          </button>
        </div>
      </main>
    </div>
  );
}
