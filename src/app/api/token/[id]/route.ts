import { NextResponse } from 'next/server';
import { fetchJupiterTokenMetadata } from '@/lib/jupiter';

export const revalidate = 60; // seconds

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    if (!id) {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }
    const { address, name, symbol, icon, usdPrice } = await fetchJupiterTokenMetadata(id);
    return NextResponse.json({ address, name, symbol, icon, usdPrice });
  } catch (err) {
    console.error('[api/token/[id]]', err);
    return NextResponse.json({ address: null, name: null, symbol: null, icon: null, usdPrice: null }, { status: 200 });
  }
}
