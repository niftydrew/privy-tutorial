import Image from 'next/image';

export function TokenRow(props: {
  logoUrl?: string | null;
  name: string;
  subtitle: string;
  amountValue?: number | null;
  priceUsd?: number | null;
}) {
  const { logoUrl, name, subtitle, amountValue, priceUsd } = props;
  const totalUsd = amountValue != null && priceUsd != null ? (amountValue * priceUsd) : null;
  return (
    <div className='flex items-center justify-between mb-2 p-4 bg-black/10 rounded-2xl'>
      <div className='flex items-center gap-3'>
        {logoUrl ? (
          <Image
            src={logoUrl}
            alt={name}
            width={32}
            height={32}
            className='size-8 rounded-full object-cover ring-1 ring-black/10'
          />
        ) : (
          <div className='size-8 rounded-full bg-black/10 ring-1 ring-black/10' />
        )}
        <div>
          <div className='text-sm font-medium'>{name}</div>
          <div className='text-sm text-gray-500 mt-[-4px]'>
            {subtitle}
          </div>
        </div>
      </div>
      <div className='text-right'>
        <div className='text-lg font-medium'>
          {totalUsd != null ? `$${totalUsd.toFixed(2)}` : '—'}
        </div>
      </div>
    </div>
  );
}
