import Image from 'next/image';
import { Skeleton } from '@/components/ui/Skeleton';

export function TokenRow(props: {
  logoUrl?: string | null;
  name: string;
  subtitle: React.ReactNode;
  amountValue?: number | null;
  priceUsd?: number | null;
  loading?: boolean;
}) {
  const { logoUrl, name, subtitle, amountValue, priceUsd, loading } = props;
  const totalUsd = amountValue != null && priceUsd != null ? (amountValue * priceUsd) : null;
  return (
    <div className='flex items-center justify-between mb-2 p-4 bg-black/10 rounded-2xl'>
      <div className='flex items-center gap-3'>
        {logoUrl ? (
          <Image
            src={logoUrl}
            alt={name}
            width={48}
            height={48}
            className='size-12 rounded-full object-cover ring-1 ring-black/10'
          />
        ) : (
          <div className='size-12 rounded-full bg-black/10 ring-1 ring-black/10' />
        )}
        <div>
          <div className='font-medium'>{name}</div>
          <div className='text-sm text-gray-500 min-h-[18px]'>
            {loading ? (
              <Skeleton className='h-3 w-24 rounded-md' />
            ) : (
              subtitle
            )}
          </div>
        </div>
      </div>
      <div className='text-right'>
        <div className='text-lg font-medium min-h-[22px]'>
          {loading ? (
            <Skeleton className='h-4 w-20 rounded-md ml-auto' />
          ) : totalUsd != null ? (
            `$${totalUsd.toFixed(2)}`
          ) : (
            '—'
          )}
        </div>
      </div>
    </div>
  );
}
