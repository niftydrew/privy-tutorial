export type JupiterToken = {
  address?: string;
  name?: string;
  symbol?: string;
  logoURI?: string;
  icon?: string;
  price?: number;
  usdPrice?: number;
  extensions?: Record<string, unknown>;
  [k: string]: unknown;
};

export async function fetchJupiterTokenMetadata(queryId: string) {
  const url = `https://lite-api.jup.ag/tokens/v2/search?query=${encodeURIComponent(queryId)}`;
  const res = await fetch(url, { next: { revalidate: 60 } });
  if (!res.ok) {
    throw new Error(`Jupiter search failed (${res.status})`);
  }
  const data = (await res.json()) as JupiterToken[] | { data?: JupiterToken[] };
  const list: JupiterToken[] = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data! : [];

  // Try to find exact match first by address or symbol, otherwise take first result
  const lowerId = queryId.toLowerCase();
  const exact = list.find(
    (t) =>
      (t.address && t.address.toLowerCase() === lowerId) ||
      (t.symbol && t.symbol.toLowerCase() === lowerId)
  );
  const token = exact ?? list[0];
  if (!token) return { address: null, name: null, symbol: null, icon: null, usdPrice: null, raw: [] as JupiterToken[] };

  const address = typeof token.address === 'string' ? token.address : null;
  const name = typeof token.name === 'string' ? token.name : null;
  const symbol = typeof token.symbol === 'string' ? token.symbol : null;
  const icon = (typeof token.logoURI === 'string' && token.logoURI) || (typeof token.icon === 'string' && token.icon) || null;
  const usdPrice =
    typeof token.usdPrice === 'number'
      ? token.usdPrice
      : typeof token.price === 'number'
      ? token.price
      : null;

  return { address, name, symbol, icon, usdPrice, raw: list };
}
