import { useEffect, useRef } from 'react';
import { animate, motion } from 'framer-motion';
import { useGame } from '../../store/gameStore';
import { engine } from '../../game/instance';
import { useLayout } from '../../hooks/useLayout';
import { RUSH_STAGES } from '../../game/mechanics/config';
import { COMBO_TIERS } from '../../game/mechanics/ComboSystem';
import { MODES } from '../../app/modes';
import { Timer } from './Timer';
import { OrderCard } from './OrderCard';
import { Icon } from './Icons';

function Ticker({ value, id }: { value: number; id: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const from = useRef(value);
  useEffect(() => {
    const c = animate(from.current, value, { duration: 0.4, onUpdate: (v) => { from.current = v; if (el.current) el.current.textContent = Math.round(v).toLocaleString('en-IN'); } });
    return () => c.stop();
  }, [value]);
  return <span ref={el} data-testid={id} data-value={value} className="tabular-nums">{value}</span>;
}

export function GameHUD() {
  const s = useGame();
  const kind = useLayout((l) => l.kind);
  const small = kind !== 'desktop';
  const next = [...COMBO_TIERS].reverse().find((t) => s.combo < t.at);
  const info = MODES[s.mode];
  const coins = (
    <div id="coin-counter" className={`flex w-fit items-center gap-1 rounded-full bg-maroon/90 font-extrabold leading-none ${small ? 'py-0.5 pl-0.5 pr-2.5 text-[17px]' : 'py-1 pl-1 pr-3.5 text-[22px]'}`}>
      <motion.span key={s.coins} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className={small ? 'text-[24px]' : 'text-[32px]'}><Icon name="coin" /></motion.span>₹<Ticker value={s.coins} id="coins" />
    </div>
  );
  const clock = (
    <div className={`flex flex-col items-center gap-1 ${kind === 'landscape' ? 'absolute left-[154px]' : ''}`}>
      <Timer small={small} />
      {(s.mode === 'classic' || s.mode === 'endless') && s.phase === 'playing' && kind !== 'landscape' && (
        <div key={s.rush} data-testid="rush" data-stage={s.rush} className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-extrabold leading-tight ${s.rush === 3 ? 'throb' : ''}`} style={{ background: ['#0c7a43', '#00897b', '#e07b00', '#d62828'][s.rush] }}>{RUSH_STAGES[s.rush].name}</div>
      )}
      {kind === 'landscape' && coins}
      {s.challenge && <div className="whitespace-nowrap rounded-full bg-maroon px-3 py-0.5 text-[14px] font-extrabold">{info.short}: {s.challenge.done}/{s.challenge.goal}</div>}
      {s.mode === 'endless' && <div className="flex text-[22px]" aria-label={`${s.lives} lives`}>{[0, 1, 2].map((i) => <span key={i} style={{ opacity: i < s.lives ? 1 : 0.2 }}><Icon name="heart" /></span>)}</div>}
    </div>
  );
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between px-2.5" style={{ paddingTop: 'max(8px, env(safe-area-inset-top))', paddingLeft: 'max(10px, env(safe-area-inset-left))', paddingRight: 'max(10px, env(safe-area-inset-right))' }}>
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="flex flex-col items-start gap-2">
          <div className={`board w-fit rounded-2xl leading-none ${small ? 'px-2.5 py-1' : 'px-4 py-1.5'}`}>
            <div className="text-[12px] font-extrabold opacity-85">Score</div>
            <div className={`font-display ${small ? 'text-[24px]' : 'text-[34px]'} leading-none`}><Ticker value={s.score} id="score" /></div>
          </div>
            {kind !== 'landscape' && coins}
          </div>
          {kind !== 'portrait' && clock}
        </div>

        {kind === 'portrait' && clock}

        <div className={`flex min-w-0 flex-1 justify-end gap-2 ${kind === 'portrait' ? 'flex-col-reverse items-end' : 'items-center'}`}>
          <motion.div key={s.combo} initial={{ scale: s.combo ? 1.25 : 1 }} animate={{ scale: 1 }} data-testid="combo" data-value={s.combo}
            className={`flex items-center gap-2 rounded-2xl leading-none ${small ? 'px-2 py-1' : 'px-3 py-1.5'}`} style={{ background: s.mult >= 3 ? '#e5186e' : s.mult >= 2 ? '#d62828' : s.mult > 1 ? '#e07b00' : 'rgb(74 15 31 / .9)' }}>
            <span className={`font-display ${small ? 'text-[20px]' : 'text-[30px]'} leading-none`}>{s.mult}x</span>
            <span className="text-[12px] font-extrabold leading-tight">Combo {s.combo}<br />{next ? `${next.at - s.combo} aur!` : 'MAX!'}</span>
          </motion.div>
          {kind === 'desktop' && <div className="rounded-2xl bg-maroon/90 px-3 py-1.5 text-center leading-none"><div className="text-[12px] font-extrabold opacity-85">Served</div><div className="font-display text-[26px] leading-none" data-testid="served">{s.served}</div></div>}
          <button type="button" aria-label="Pause" data-testid="pause" onClick={() => engine.pause()} className={`press pointer-events-auto grid place-items-center rounded-2xl border-0 bg-malai text-maroon ${small ? 'h-11 w-11 text-[24px]' : 'h-14 w-14 text-[30px]'}`} style={{ boxShadow: '0 4px 0 #c99a5c' }}><Icon name="pause" /></button>
        </div>
      </div>
      {[0, 1, 2].map((i) => <OrderCard key={i} slot={i} />)}
    </>
  );
}
