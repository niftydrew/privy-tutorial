// Simple deterministic gradient generator based on an input string
export function gradientFromString(input: string | null | undefined) {
  const seed = (input ?? 'default').toString();
  let hash = 5381;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 33) ^ seed.charCodeAt(i);
  }
  // Normalize to [0, 360)
  const hue1 = ((hash >>> 0) % 360);
  const hue2 = ((hash >>> 5) % 360);
  const s1 = 65;
  const l1 = 55;
  const s2 = 70;
  const l2 = 50;
  const color1 = `hsl(${hue1} ${s1}% ${l1}%)`;
  const color2 = `hsl(${(hue2 + 40) % 360} ${s2}% ${l2}%)`;
  return {
    color1,
    color2,
    css: `linear-gradient(135deg, ${color1}, ${color2})`,
  };
}
