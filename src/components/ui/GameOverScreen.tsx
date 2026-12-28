import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../store/gameStore';
import { useLayout } from '../../hooks/useLayout';
import { tierFor } from '../../game/mechanics/ScoringSystem';
import { engine } from '../../game/instance';
import { LEVELS } from '../../game/mechanics/config';
import { AdSlot } from './AdSlot';
import { MODES } from '../../app/modes';
import type { RoundResult } from '../../game/engine';

const shareText = (r: RoundResult) => `Chai Wala Rush: ${r.score.toLocaleString('en-IN')} points, ${r.served} chai served, ₹${r.coins} kamaaye! Main hoon "${tierFor(r.served).title}". Tu kitni bana lega?`;

export function GameOverScreen({ onAgain, onMenu }: { onAgain: () => void; onMenu: () => void }) {
  const r = useGame((s) => s.result);
  const isBest = useGame((s) => s.isBest);
  const awards = useGame((s) => s.awards);
  const kind = useLayout((l) => l.kind);
  const [shared, setShared] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  const [adReady, setAdReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setAdReady(true), 1500); return () => clearTimeout(t); }, []);
  const box = useRef<HTMLTextAreaElement>(null);
  // Fast tappers are still tapping when the round ends, so buttons wake up a beat later.
  useEffect(() => { const t = setTimeout(() => setArmed(true), 650); return () => clearTimeout(t); }, []);
  useEffect(() => { if (isBest || r?.won) { engine.bus.emit({ type: 'party' }); const t = setTimeout(() => engine.bus.emit({ type: 'party' }), 600); return () => clearTimeout(t); } }, [isBest, r]);
  if (!r) return null;
  const challenge = r.won !== null;
  const tier = tierFor(r.served);
  const title = challenge ? (r.won ? 'Challenge jeet liya!' : 'Challenge reh gaya') : tier.title;
  const line = challenge ? MODES[r.mode].goal : tier.line;
  const rows: [string, string | number, string][] = [
    ['Chai served', r.served, 'r-served'], ['Perfect orders', r.perfect, 'r-perfect'], ['Incorrect orders', r.wrong, 'r-wrong'], ['Customers lost', r.left, 'r-left'],
    ['Best combo', r.bestCombo, 'r-combo'], ['Avg serve time', r.served ? `${r.avgServe.toFixed(1)}s` : '-', 'r-avg'], ['Money earned', `₹${r.coins}`, 'r-coins'], ...(r.mode === 'endless' ? [['Survived', `${Math.floor(r.seconds)}s`, 'r-time'] as [string, string, string]] : []),
  ];
  const share = async () => {
    const text = `${shareText(r)}`;
    const url = location.protocol.startsWith('http') && !/claude/.test(location.hostname) ? location.href : undefined;
    const data = { title: 'Chai Wala Rush', text, ...(url ? { url } : {}) };
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare(data))) { await navigator.share(data); setShared('Share ho gaya!'); return; }
    } catch (e) { if ((e as Error).name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url ? `${text} ${url}` : text); setShared('Copy ho gaya. Ab dosto ko bhejo!'); return; } catch { /* fall through */ }
    setShared('manual');
    setTimeout(() => box.current?.select(), 60);
  };
  const wide = kind === 'landscape';
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-40 overflow-auto bg-raat/60 p-3" role="dialog" aria-label="Round over" data-testid="over">
      <div className="flex min-h-full flex-col items-center justify-center">
        <div className={`flex w-full ${wide ? 'max-w-[760px] items-center gap-5' : 'max-w-[400px] flex-col gap-4'}`} style={{ pointerEvents: armed ? 'auto' : 'none' }}>
          <motion.div initial={{ y: -420, rotate: -7 }} animate={{ y: 0, rotate: -1.2 }} transition={{ type: 'spring', stiffness: 130, damping: 15 }} className="bill relative flex-1 px-5 pb-6 pt-4">
            <div className="flex items-baseline justify-between text-[15px] font-extrabold"><span>Tapri ka Hisaab</span><span>{MODES[r.mode].name}{r.level !== 'normal' && ` · ${LEVELS[r.level].name}`}</span></div>
            <div className="my-2 border-t-2 border-dashed border-[#b99a72]" />
            <div className="text-center">
              <div className="font-display text-[clamp(26px,7.4vw,34px)] leading-[1.05] text-gulabi">{title}</div>
              <div className="mt-0.5 text-[15px] leading-tight">{line}</div>
              {!wide && <div className="mt-2 text-[14px] font-extrabold leading-none">Final Score</div>}
              <div className="font-display text-[62px] leading-none" data-testid="r-score">{r.score.toLocaleString('en-IN')}</div>
              {isBest && r.score > 0 && <motion.div initial={{ scale: 3, opacity: 0, rotate: 8 }} animate={{ scale: 1, opacity: 1, rotate: -3 }} transition={{ delay: 0.75, duration: 0.18 }} className="font-display mx-auto w-fit rounded-lg border-4 border-laal px-2.5 text-[18px] leading-tight text-laal">New High Score!</motion.div>}
            </div>
            <div className="my-2 border-t-2 border-dashed border-[#b99a72]" />
            <dl className={`m-0 grid gap-x-6 text-[17px] font-extrabold leading-[1.45] ${wide ? 'grid-cols-2' : ''}`}>
              {rows.map(([k, v, id]) => <div key={k} className="flex justify-between"><dt>{k}</dt><dd className="m-0 tabular-nums" data-testid={id}>{v}</dd></div>)}
            </dl>
            {awards.length > 0 && <div className="mt-2 flex flex-wrap justify-center gap-1" data-testid="awards">{awards.map((a) => <span key={a} className="rounded-full bg-haldi px-2 py-0.5 text-[13px] font-extrabold leading-tight text-maroon">★ {a}</span>)}</div>}
          </motion.div>
          <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className={`grid gap-3 ${wide ? 'w-[250px]' : ''}`}>
            <button type="button" data-testid="again" onClick={onAgain} className="btn-play press font-display rounded-[22px] py-4 text-[34px] leading-none">Play Again</button>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" data-testid="menu" onClick={onMenu} className="btn-side press rounded-2xl border-0 py-2.5 text-[17px] font-extrabold">Main Menu</button>
              <button type="button" data-testid="share" onClick={share} className="press rounded-2xl border-0 bg-[#1b9a55] py-2.5 text-[17px] font-extrabold" style={{ boxShadow: '0 5px 0 #0c5a33' }}>Share Score</button>
            </div>
            {shared === 'manual' ? <textarea ref={box} readOnly value={shareText(r)} rows={3} className="w-full rounded-xl border-0 bg-malai p-2 text-[16px] text-maroon" aria-label="Copy this text" /> : shared && <p className="m-0 text-center text-[16px] font-extrabold" role="status">{shared}</p>}
          </motion.div>
        </div>
        {/* Well below the buttons, and only after the last excited taps of the round are over. */}
        <div className="mt-8 w-full max-w-[728px] shrink-0" style={{ height: 100 }}>{adReady && <AdSlot unit="game" height={100} />}</div>
      </div>
    </motion.div>
  );
}
