import { useEffect, useRef } from 'react';

/** AdSense units. The loader script is in index.html. Never place one on the gameplay screen. */
const SLOTS = { main: '6473860531', game: '2091286068' } as const;

/**
 * A fixed-height responsive unit: the space is reserved up front, so a late ad never pushes a
 * button under someone's thumb.
 */
export function AdSlot({ unit, height, className = '' }: { unit: keyof typeof SLOTS; height: number; className?: string }) {
  const pushed = useRef(false);
  useEffect(() => {
    if (pushed.current) return;
    pushed.current = true;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch { /* blocked or unavailable: the space stays empty */ }
  }, []);
  return (
    <aside className={className} style={{ height }} aria-label="Advertisement">
      <ins className="adsbygoogle" style={{ display: 'block', width: '100%', height }} data-ad-client="ca-pub-5816011706880814" data-ad-slot={SLOTS[unit]} />
    </aside>
  );
}
