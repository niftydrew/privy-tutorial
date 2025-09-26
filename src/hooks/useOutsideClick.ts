import { useEffect } from 'react';

export function useOutsideClick(opts: {
  ref: React.RefObject<HTMLElement | null>;
  enabled: boolean;
  onOutside: () => void;
}) {
  const { ref, enabled, onOutside } = opts;

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (!enabled) return;
      const el = ref.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) {
        onOutside();
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [enabled, onOutside, ref]);
}
