import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { engine, fx } from '../../game/instance';
import { useGame } from '../../store/gameStore';
import { useDrag } from '../../game/input';
import { anchorScreen, toScreen } from '../../game/fx/anchors';
import { RUSH_STAGES, SLOT_X, SLOT_Z } from '../../game/mechanics/config';
import { useLayout } from '../../hooks/useLayout';
import { Icon } from './Icons';

interface Float { id: number; x: number; y: number; text: string; color: string; big?: boolean; delay?: number }
interface Coin { id: number; x: number; y: number; tx: number; ty: number; delay: number; bend: number }
interface Banner { id: number; title: string; sub?: string; tone: string }
interface Pay { id: number; amount: number; tip: number; from: string }
let uid = 1;

const CHAOS: Record<string, [string, string, string]> = {
  overflow: ['Overflow alert!', 'Aanch kam karo, jaldi!', '#d62828'],
  doodh: ['Doodh khatam!', 'Doodh ka dabba tap karke bharo', '#1b7fb5'],
  anger: ['Customer garam!', 'Pehle isko chai do', '#d62828'],
  special: ['Order badal gaya!', 'Card dobara dekho', '#5b2a86'],
  traffic: ['PEEE POOO PEEE!', 'Side do bhai, side!', '#e07b00'],
  expert: ['Chai Expert aa raha hai', 'Taazi chai chahiye, 6 second ke andar', '#0c7a43'],
  vip: ['VIP alert!', 'Superstar ko perfect Special do', '#e5186e'],
  blast: ['CHAI BLAST!', 'Sabko same chai. Ek patila, chaar glass!', '#e5186e'],
};

/** Everything that pops, flies or shouts in screen space. Never catches taps. */
export function FxOverlay() {
  const [floats, setFloats] = useState<Float[]>([]);
  const [coins, setCoins] = useState<Coin[]>([]);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [combo, setCombo] = useState<{ id: number; label: string; mult: number } | null>(null);
  const [pay, setPay] = useState<Pay | null>(null);
  const [count, setCount] = useState<string | null>(null);
  const [smoke, setSmoke] = useState(0);
  const hot = useGame((s) => s.finalTen);
  const rush = useGame((s) => (s.phase === 'playing' ? s.rush : 0));
  const phase = useGame((s) => s.phase);
  const { kind, insets } = useLayout();
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
    const float = (f: Omit<Float, 'id'>) => { const id = uid++; setFloats((l) => [...l.slice(-7), { ...f, id }]); later(() => setFloats((l) => l.filter((k) => k.id !== id)), 1300); };
    const say = (title: string, sub: string | undefined, tone: string, ms = 1900) => { const id = uid++; setBanner({ id, title, sub, tone }); later(() => setBanner((b) => (b?.id === id ? null : b)), ms); };
    const at = (slot: number, y = 1.5) => toScreen(SLOT_X[slot], y, SLOT_Z);
    const off = engine.bus.on((e) => {
      switch (e.type) {
        case 'round-start': setFloats([]); setCoins([]); setBanner(null); setCombo(null); setPay(null); break;
        case 'go': setCount('CHAI!'); later(() => setCount(null), 650); break;
        case 'correct': {
          const p = at(e.slot);
          float({ ...p, text: `+${e.points}`, color: '#ffcf33', big: true });
          if (e.perfect) float({ x: p.x, y: p.y + 44, text: 'PERFECT!', color: '#7dffb0', delay: 0.12 });
          else if (e.fast) float({ x: p.x, y: p.y + 44, text: 'FAST!', color: '#8fe9ff', delay: 0.12 });
          break;
        }
        case 'paid': {
          const p = at(e.slot, 1.2);
          const el = document.getElementById('coin-counter')?.getBoundingClientRect();
          const n = fx.reduced ? 1 : Math.min(7, 3 + Math.floor(e.amount / 15));
          const batch = Array.from({ length: n }, (_, i): Coin => ({ id: uid++, x: p.x, y: p.y, tx: (el?.left ?? 40) + 14, ty: (el?.top ?? 20) + 14, delay: 0.1 + i * 0.055, bend: (Math.random() - 0.5) * 130 }));
          setCoins((c) => [...c, ...batch]);
          later(() => setCoins((c) => c.filter((k) => !batch.includes(k))), 1300);
          const id = uid++;
          setPay({ id, amount: e.amount, tip: e.tip, from: e.from });
          later(() => setPay((k) => (k?.id === id ? null : k)), 1900);
          break;
        }
        case 'biscuit': float({ ...at(e.slot, 1.2), text: `₹${e.amount} biscuit!`, color: '#ffd98a' }); break;
        case 'rush': if (e.stage === 3) say('CHAOS MODE!', 'Aakhri 15 second, sab aa gaye!', '#d62828', 1800); else if (e.stage) say(RUSH_STAGES[e.stage].name, undefined, e.stage === 2 ? '#e07b00' : '#00897b', 1100); break;
        case 'wrong': float({ ...at(e.slot), text: e.lost ? `${e.lost}` : 'Galat!', color: '#ff6b6b', big: true }); break;
        case 'left': float({ ...at(e.slot), text: e.lost ? `${e.lost}` : 'Gaya!', color: '#ff6b6b', big: true }); break;
        case 'spill': float({ ...toScreen(0, 1.8, 0.4), text: `${e.lost || ''} -2s`, color: '#ff6b6b', big: true }); say('Chai giri!', undefined, '#d62828', 1100); break;
        case 'alert': say('Overflow alert!', 'Aanch kam karo ya chai daalo!', '#d62828', 1300); break;
        case 'combo': { const id = uid++; setCombo({ id, label: e.label, mult: e.mult }); later(() => setCombo((c) => (c?.id === id ? null : c)), 1250); break; }
        case 'combo-break': say('Combo toot gaya!', undefined, '#4a0f1f', 900); break;
        case 'chaos': { const [t, s, c] = CHAOS[e.id]; if (e.id !== 'overflow') say(t, s, c, e.id === 'blast' ? 2300 : 1900); if (e.id === 'traffic') { setSmoke(uid++); later(() => setSmoke(0), 1700); } break; }
        case 'final-ten': say('LAST 10 SECONDS!', 'Jaldi jaldi jaldi!', '#d62828', 1500); break;
        case 'second': if (e.left <= 3 && e.left > 0) { setCount(String(e.left)); later(() => setCount((c) => (c === String(e.left) ? null : c)), 800); } break;
        case 'over': setCount(null); setBanner(null); break;
        default:
      }
    });
    const list = timers.current;
    return () => { off(); list.forEach(clearTimeout); };
  }, []);

  if (phase === 'menu') return null;
  const mid = insets.top + (innerHeight - insets.top - insets.bottom) * 0.42;
  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {(hot || rush === 3) && <div className="vignette absolute inset-0" style={hot ? undefined : { boxShadow: 'inset 0 0 60px 10px rgb(214 40 40 / .4)' }} />}
      <AnimatePresence>{smoke > 0 && <motion.div key={smoke} initial={{ x: '-110%' }} animate={{ x: '110%' }} exit={{ opacity: 0 }} transition={{ duration: 1.6, ease: 'linear' }} className="absolute inset-y-[18%] w-full" style={{ background: 'radial-gradient(closest-side, rgb(90 80 92 / .55), rgb(90 80 92 / .32) 55%, transparent)' }} />}</AnimatePresence>

      {phase === 'countdown' && <div className="absolute inset-x-0 text-center" style={{ top: mid - 40 }}><motion.span initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }} className="pop-text inline-block text-6xl max-sm:text-5xl">Taiyaar?</motion.span></div>}
      <AnimatePresence>{count && <motion.div key={count} initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ duration: 0.2 }} className="pop-text absolute inset-x-0 text-center text-[120px] leading-none max-sm:text-[92px]" style={{ top: mid - 70 }}>{count}</motion.div>}</AnimatePresence>

      <AnimatePresence>
        {banner && !combo && (
          <motion.div key={banner.id} initial={{ x: '-105%', skewX: -8 }} animate={{ x: 0, skewX: -4 }} exit={{ x: '105%', skewX: -8 }} transition={{ type: 'spring', stiffness: 420, damping: 32 }} className="absolute inset-x-0 py-1 text-center" style={{ bottom: kind === 'landscape' ? 10 : insets.bottom + 8, left: kind === 'landscape' ? insets.left : 0, right: kind === 'landscape' ? insets.right : 0, background: banner.tone, boxShadow: '0 0 0 4px #ffb703' }}>
            <div className="font-display text-[30px] leading-none max-sm:text-[26px]">{banner.title}</div>
            {banner.sub && <div className="mt-0.5 text-[16px] font-extrabold leading-tight max-sm:text-[15px]">{banner.sub}</div>}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {combo && (
          <motion.div key={combo.id} initial={{ scale: 0.2, rotate: -18, opacity: 0 }} animate={{ scale: [0.2, 1.25, 1], rotate: -5, opacity: 1 }} exit={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.38 }} className="absolute inset-x-0 text-center" style={{ top: mid - 84 }}>
            <div className="pop-text text-[104px] leading-[.9] max-sm:text-[80px]">{combo.mult}x</div>
            <div className="pop-text text-5xl leading-none max-sm:text-[34px]">{combo.label}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {floats.map((f) => (
        <motion.div key={f.id} initial={{ x: f.x, y: f.y, scale: 0.4, opacity: 0 }} animate={{ y: f.y - 92, scale: [0.4, 1.3, 1], opacity: [0, 1, 1, 0] }} transition={{ duration: 1.15, delay: f.delay ?? 0, ease: 'easeOut' }} className="absolute left-0 top-0">
          <span className={`font-display inline-block -translate-x-1/2 whitespace-nowrap leading-none ${f.big ? 'text-5xl max-sm:text-[40px]' : 'text-2xl'}`} style={{ color: f.color, textShadow: '0 0 2px #2b0913, 2px 3px 0 #2b0913, -1px -1px 0 #2b0913' }}>{f.text}</span>
        </motion.div>
      ))}
      {coins.map((c) => (
        <motion.div key={c.id} initial={{ x: c.x, y: c.y, scale: 0.3 }} animate={{ x: [c.x, (c.x + c.tx) / 2 + c.bend, c.tx], y: [c.y, Math.min(c.y, c.ty) + 60, c.ty], scale: [0.3, 1.25, 0.7], rotateY: [0, 540, 900] }} transition={{ duration: 0.68, delay: c.delay, ease: 'easeIn' }} exit={{ opacity: 0 }} className="absolute left-0 top-0 text-[30px]"><Icon name="coin" /></motion.div>
      ))}

      <PaymentToast pay={pay} style={kind === 'desktop' ? { right: 16, top: 104 } : kind === 'portrait' ? { right: 8, bottom: insets.bottom + 70 } : { right: insets.right + 6, bottom: 12 }} />
      <DragGhost />
    </div>
  );
}

function PaymentToast({ pay, style }: { pay: Pay | null; style: React.CSSProperties }) {
  return (
    <div className="absolute" style={style} role="status">
      <AnimatePresence mode="popLayout">
        {pay && (
          <motion.div key={pay.id} data-testid="payment" initial={{ x: 260, rotate: 6 }} animate={{ x: 0, rotate: [6, -3, 0] }} exit={{ x: 260, opacity: 0 }} transition={{ type: 'spring', stiffness: 480, damping: 28, rotate: { duration: 0.35 } }}
            className="flex items-center gap-2.5 rounded-2xl bg-white py-1.5 pl-2 pr-3.5 text-hara" style={{ boxShadow: '0 0 0 3px #1fae62, 0 10px 24px rgb(12 60 33 / .4)' }}>
            <motion.span initial={{ scale: 0 }} animate={{ scale: [0, 1.4, 1] }} transition={{ delay: 0.12, duration: 0.3 }} className="grid h-10 w-10 place-items-center rounded-full bg-[#1fae62] text-[24px] text-white"><Icon name="tick" /></motion.span>
            <span className="whitespace-nowrap leading-none"><span className="font-display block text-[28px] leading-none">₹{pay.amount}</span><span className="text-[13px] font-extrabold">received from {pay.from}!{pay.tip ? ` ₹${pay.tip} tip` : ''}</span></span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DragGhost() {
  const { id, x, y, active, over } = useDrag();
  if (!id || !active) return null;
  const icon = id.startsWith('cup-') ? engine.cups[Number(id.slice(4))]?.size ?? 'cutting' : id;
  const o = over ? anchorScreen(over) : null;
  return (
    <>
      {o && <div className="absolute left-0 top-0" style={{ transform: `translate(${o.x}px, ${o.y}px)` }}><div className="throb h-24 w-24 rounded-full border-[5px] border-dashed border-gulabi" style={{ marginLeft: -48, marginTop: -48 }} /></div>}
      <div className="absolute left-0 top-0 text-[58px]" style={{ transform: `translate(${x}px, ${y - 26}px) translate(-50%, -50%) rotate(-10deg)`, filter: 'drop-shadow(0 8px 6px rgb(43 9 19 / .4))' }}><Icon name={icon} /></div>
    </>
  );
}
