import { useRef } from 'react';
import { engine } from '../../game/instance';
import { useGame } from '../../store/gameStore';
import { useRaf } from '../../hooks/useRaf';

export function Timer({ small }: { small: boolean }) {
  const hot = useGame((s) => s.finalTen);
  const endless = useGame((s) => !Number.isFinite(engine.timer.limit) && s.phase !== 'menu');
  const text = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  useRaf(() => {
    const t = engine.timer;
    const s = engine.mode === 'tutorial' ? 60 : t.finite ? Math.ceil(t.left) : Math.floor(t.elapsed);
    if (text.current && text.current.textContent !== String(s)) text.current.textContent = String(s);
    if (ring.current) ring.current.style.setProperty('--k', String(t.finite ? t.left / t.limit : 1));
  });
  const d = small ? 64 : 84;
  return (
    <div className={hot ? 'throb' : ''} role="timer" aria-label={endless ? 'Seconds survived' : 'Seconds left'}>
      <div ref={ring} className="grid place-items-center rounded-full"
        style={{ width: d, height: d, background: `conic-gradient(${hot ? '#ff3b3b' : '#ffb703'} calc(var(--k,1)*360deg), #2b0913 0)`, boxShadow: '0 4px 0 #2b0913' }}>
        <div className="grid place-items-center rounded-full" style={{ width: d - 14, height: d - 14, background: hot ? '#d62828' : '#4a0f1f' }}>
          <span ref={text} data-testid="timer" className="font-display leading-none tabular-nums" style={{ fontSize: d * 0.46 }}>60</span>
        </div>
      </div>
    </div>
  );
}
