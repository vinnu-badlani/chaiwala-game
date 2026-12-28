import { useEffect, useRef } from 'react';

/** Per-frame DOM writes without React renders. */
export function useRaf(cb: () => void) {
  const f = useRef(cb);
  f.current = cb;
  useEffect(() => {
    let id = 0;
    const loop = () => { f.current(); id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []);
}
