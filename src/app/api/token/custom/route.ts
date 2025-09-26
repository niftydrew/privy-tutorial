import { NextResponse } from 'next/server';
import { fetchJupiterTokenMetadata } from '@/lib/jupiter';

export const revalidate = 60; // seconds

export async function GET() {
  try {
    const id = process.env.CUSTOM_TOKEN_ID;
    if (!id) {
      return NextResponse.json({ error: 'CUSTOM_TOKEN_ID is not set' }, { status: 500 });
    }
    const { symbol, icon, usdPrice } = await fetchJupiterTokenMetadata(id);
    return NextResponse.json({ symbol, icon, usdPrice });
  } catch (err) {
    console.error('[api/token/custom]', err);
    return NextResponse.json({ symbol: null, icon: null, usdPrice: null }, { status: 200 });
  }
}
