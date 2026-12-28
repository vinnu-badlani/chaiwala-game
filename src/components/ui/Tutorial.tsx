import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { engine } from '../../game/instance';
import { useGame } from '../../store/gameStore';
import { useSave } from '../../store/saveStore';
import { useLayout } from '../../hooks/useLayout';
import { anchorScreen } from '../../game/fx/anchors';
import { useRaf } from '../../hooks/useRaf';
import { Icon } from './Icons';

const TEXT: Record<string, [string, string]> = {
  cutting: ['1. Glass uthao', 'Customer ko Cutting chahiye. Chhota glass tap karo.'],
  water: ['2. Paani daalo', 'Matka tap karo. Paani hamesha pehle.'],
  tea: ['2. Patti daalo', 'Card pe patti 1 likhi hai. Ek tap.'],
  milk: ['2. Doodh daalo', 'Doodh bhi 1. Ek tap.'],
  sugar: ['2. Chini daalo', 'Card pe chini 2 hai. Do baar tap karo.'],
  flame: ['3. Gas on karo', 'Bina ubaal ke chai nahi banti!'],
  wait: ['3. Ubaal aane do…', 'Bas ek second.'],
  pour: ['4. Chai daalo', 'Taiyaar! Patila tap karke glass bharo.'],
  customer: ['5. Serve karo', 'Customer ko tap karo.'],
  dump: ['Gadbad ho gayi!', 'Koi baat nahi. Dustbin tap karke phir se banao.'],
  paid: ['Paisa aa gaya!', 'Sahi chai, turant payment. Perfect ho toh tip bhi!'],
  hold: ['Pehla customer aa raha hai…', 'Uska order card dekhna.'],
};

/** The next thing to tap, recomputed from the real game state, so a wrong tap never breaks it. */
export function useCoach(): string | null {
  useGame((s) => s.recipe);
  useGame((s) => s.cups);
  useGame((s) => s.slots);
  useGame((s) => s.stage);
  const mode = useGame((s) => s.mode);
  const phase = useGame((s) => s.phase);
  if (mode !== 'tutorial' || phase !== 'playing') return null;
  const c = engine.atSlot(1);
  if (c?.state !== 'waiting') return null;
  return engine.nextStep(1)?.target ?? null;
}

export function Tutorial({ step, onStart }: { step: string | null; onStart: () => void }) {
  const served = useGame((s) => s.served);
  const phase = useGame((s) => s.phase);
  const { kind, touch, insets } = useLayout();
  const hand = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => { if (!served) return; const t = setTimeout(() => setDone(true), 1500); return () => clearTimeout(t); }, [served]);
  useRaf(() => {
    if (!hand.current || !step) return;
    const id = touch && (step === 'flame' || step === 'pour') ? 'main' : step;
    const el = document.querySelector<HTMLElement>(`[data-act="${id}"]`);
    let { x, y } = anchorScreen(step);
    if (el) { const b = el.getBoundingClientRect(); x = b.left + b.width / 2; y = b.top + b.height * 0.55; }
    hand.current.style.transform = `translate3d(${x - 10}px, ${y}px, 0)`;
  });
  const finish = () => { useSave.setState({ tutorialDone: true }); onStart(); };
  const [t, d] = TEXT[served ? 'paid' : step?.startsWith('customer') ? 'customer' : step ?? 'hold'] ?? TEXT.hold;

  if (done) return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-raat/65 p-4" role="dialog" aria-label="Practice complete">
      <motion.div initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 17 }} className="board w-full max-w-[420px] rounded-3xl p-5 text-center">
        <h2 className="font-display m-0 text-[42px] leading-none text-haldi">Shabaash!</h2>
        <p className="mb-2 mt-3 text-[17px] leading-snug">Ek patila mein <b className="text-haldi">4 cutting</b> banti hain. Do logon ka order same ho toh dobara mat banao!</p>
        <p className="mb-4 mt-0 text-[17px] leading-snug">Jhaag upar aaye toh <b className="text-haldi">aanch kam</b> karo.</p>
        <button type="button" data-testid="start-real" onClick={finish} className="btn-play press font-display w-full rounded-2xl py-3.5 text-[30px] leading-none">Asli Rush Shuru!</button>
      </motion.div>
    </div>
  );
  if (phase !== 'playing' && phase !== 'countdown') return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      <div className="absolute inset-x-0 flex justify-center px-3" style={{ bottom: kind === 'landscape' ? 8 : insets.bottom + 10, paddingLeft: insets.left + 12, paddingRight: insets.right + 12 }}>
        <motion.div key={t} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="board flex max-w-[460px] items-center gap-3 rounded-2xl px-3.5 py-1.5">
          <div className="min-w-0"><div className="text-[18px] font-extrabold leading-tight text-haldi" data-testid="coach">{t}</div><div className="text-[15px] leading-tight">{d}</div></div>
          <button type="button" data-testid="skip" onClick={finish} className="press pointer-events-auto rounded-xl border-0 bg-malai px-3 py-2 text-[15px] font-extrabold text-maroon">Skip</button>
        </motion.div>
      </div>
      {step && step !== 'wait' && <div ref={hand} className="absolute left-0 top-0"><div className="bob text-[56px]" style={{ filter: 'drop-shadow(0 5px 3px rgb(43 9 19 / .5))' }}><Icon name="hand" /></div></div>}
    </div>
  );
}
