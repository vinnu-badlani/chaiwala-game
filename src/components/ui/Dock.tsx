import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGame } from '../../store/gameStore';
import { engine } from '../../game/instance';
import { act, KEY_LABEL, press } from '../../game/input';
import { anchorScreen, ANCHORS } from '../../game/fx/anchors';
import { useLayout } from '../../hooks/useLayout';
import { useRaf } from '../../hooks/useRaf';
import { Icon, LABEL } from './Icons';

const BASICS = ['water', 'tea', 'milk', 'sugar'];
const FLAVORS = ['adrak', 'elaichi', 'masala'];
const CUPS = ['cutting', 'full'];

function Tile({ id, hint }: { id: string; hint: string | null }) {
  const count = useGame((s) => (id === 'water' || id === 'tea' || id === 'milk' || id === 'sugar' ? s.recipe[id] : s.recipe.flavors.includes(id as never) ? 1 : 0));
  const empty = useGame((s) => id === 'milk' && s.milkEmpty);
  const cup = CUPS.includes(id);
  return (
    <button type="button" data-act={id} aria-label={LABEL[id]} className={`tile press flex flex-col items-center justify-center border-0 p-0 ${hint === id ? 'hint' : ''} ${empty ? 'wiggle' : ''}`}
      style={cup ? { background: '#ffd98a' } : empty ? { background: '#ffb3b3' } : undefined}
      onPointerDown={(e) => { e.preventDefault(); act(id); }} onClick={(e) => { if (e.detail === 0) act(id); }}>
      <Icon name={id} className="text-[30px]" />
      <span className="text-[13px] font-extrabold leading-none">{empty ? 'Bharo!' : LABEL[id]}</span>
      {count > 0 && <span className="absolute -right-1 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-gulabi px-1 text-[14px] font-extrabold leading-none text-white">{count}</span>}
    </button>
  );
}

/** What is in the patila right now, plus how far it has boiled. */
function PotStrip({ vertical = false }: { vertical?: boolean }) {
  const r = useGame((s) => s.recipe);
  const servings = useGame((s) => s.servings);
  const stage = useGame((s) => s.stage);
  const bar = useRef<HTMLSpanElement>(null);
  useRaf(() => {
    if (!bar.current) return;
    const p = engine.pot;
    bar.current.style.transform = `scaleX(${p.ready ? 1 : p.boil})`;
    bar.current.style.background = p.stage === 'alert' ? '#e02424' : p.ready ? '#1fae62' : '#ff9f1c';
  });
  const items: [string, number][] = [['tea', r.tea], ['milk', r.milk], ['sugar', r.sugar], ...r.flavors.map((f): [string, number] => [f, 1])];
  const label = { empty: 'Patila khaali', mixing: 'Gas on karo', heating: 'Ubal raha hai…', ready: 'Chai taiyaar!', alert: 'AANCH KAM KARO!' }[stage];
  return (
    <div className="min-w-0 flex-1" data-testid="pot" data-stage={stage}>
      <div className="flex items-center justify-between gap-2 text-[13px] font-extrabold leading-none">
        <span className={stage === 'alert' ? 'text-[#ff9d9d]' : stage === 'ready' ? 'text-[#8df0b4]' : ''}>{label}</span>
        <span className="flex gap-0.5" aria-label={`${servings} servings left`}>{[0, 1, 2, 3].map((i) => <span key={i} className="block h-2.5 w-2 rounded-b-sm" style={{ background: i < servings ? '#e0a060' : '#ffffff2e' }} />)}</span>
      </div>
      <span className="my-1.5 block h-2 overflow-hidden rounded-full bg-black/40"><span ref={bar} className="block h-full origin-left" /></span>
      <div className={`flex gap-1 ${vertical ? 'flex-wrap' : ''}`} style={{ minHeight: 24 }}>
        {r.water === 0 ? <span className="text-[13px] opacity-75">Paani, patti, doodh, chini</span> : items.filter(([, n]) => n > 0).map(([k, n]) => (
          <span key={k} className="inline-flex items-center rounded-lg bg-malai py-0.5 pl-0.5 pr-1.5 text-[13px] font-extrabold leading-none text-maroon"><Icon name={k} className="text-[18px]" />{n}</span>
        ))}
      </div>
    </div>
  );
}

const MAIN = {
  light: { icon: 'flame', text: 'Gas On', bg: '#1b7fb5' }, boiling: { icon: 'flame', text: 'Ubaal…', bg: '#6b4a3a' }, pour: { icon: 'pour', text: 'Daalo!', bg: '#1b9a55' },
  calm: { icon: 'flame', text: 'Aanch Kam', bg: '#d62828' }, cup: { icon: 'cutting', text: 'Glass lo', bg: '#6b4a3a' },
};
function MainButton({ hint, className = '', keyHint = false }: { hint: string | null; className?: string; keyHint?: boolean }) {
  const kind = useGame((s) => s.main);
  const alert = useGame((s) => s.stage === 'alert');
  const m = MAIN[kind];
  const wants = hint === 'flame' || hint === 'pour';
  return (
    <button type="button" data-act="main" data-kind={kind} className={`press flex items-center justify-center gap-1.5 rounded-2xl border-0 px-3 font-extrabold text-white ${alert ? 'throb' : ''} ${wants ? 'hint' : ''} ${className}`}
      style={{ background: m.bg, boxShadow: '0 5px 0 rgb(43 9 19 / .55)', touchAction: 'none' }}
      onPointerDown={(e) => { e.preventDefault(); act('main'); }} onClick={(e) => { if (e.detail === 0) act('main'); }}>
      <Icon name={m.icon} className="text-[28px]" /><span className="text-[17px] leading-none">{m.text}</span>
      {keyHint && <kbd className="rounded-md bg-white/20 px-1.5 text-[13px]">Space</kbd>}
    </button>
  );
}
function DumpButton({ className = '', hint }: { className?: string; hint: string | null }) {
  return (
    <button type="button" data-act="dump" aria-label="Throw away the pot" className={`tile press grid place-items-center border-0 ${hint === 'dump' ? 'hint' : ''} ${className}`}
      onPointerDown={(e) => { e.preventDefault(); act('dump'); }} onClick={(e) => { if (e.detail === 0) act('dump'); }}><Icon name="dump" className="text-[26px]" /></button>
  );
}

/** Key caps floating over the 3D props, desktop only. */
function KeyCaps({ hint }: { hint: string | null }) {
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const ids = [...BASICS, ...FLAVORS, ...CUPS];
  useRaf(() => ids.forEach((id) => {
    const el = refs.current[id];
    if (!el) return;
    const p = anchorScreen(id);
    const lift = ANCHORS[id][2] > 0.8 ? 24 : 8;
    el.style.transform = `translate3d(${p.x}px, ${p.y + lift}px, 0) translate(-50%, -50%)`;
  }));
  return (
    <>
      {ids.map((id) => (
        <div key={id} ref={(e) => { refs.current[id] = e; }} onPointerDown={(e) => { e.preventDefault(); if (CUPS.includes(id)) act(id); else press(id, e.clientX, e.clientY); }} className="absolute left-0 top-0 flex cursor-pointer items-center gap-1 rounded-full bg-maroon/90 py-0.5 pl-0.5 pr-1.5 text-[13px] font-extrabold leading-none max-[1120px]:text-[12px]" style={{ outline: hint === id ? '3px solid #e5186e' : undefined }}>
          <kbd className="grid h-[19px] min-w-[19px] place-items-center rounded-full bg-haldi text-[12px] text-maroon">{KEY_LABEL[id]}</kbd>{LABEL[id]}
        </div>
      ))}
    </>
  );
}

export function Dock({ hint }: { hint: string | null }) {
  const { kind, touch, insets } = useLayout();
  if (kind === 'portrait') return (
    <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[760px] px-2" style={{ height: insets.bottom, paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}>
      <div className="grid h-full grid-cols-5 grid-rows-[1fr_1fr_60px] gap-2 rounded-t-3xl bg-maroon/85 p-2 pb-1">
        {BASICS.map((id) => <Tile key={id} id={id} hint={hint} />)}<Tile id="cutting" hint={hint} />
        {FLAVORS.map((id) => <Tile key={id} id={id} hint={hint} />)}<DumpButton hint={hint} /><Tile id="full" hint={hint} />
        <div className="col-span-5 flex items-center gap-3"><PotStrip /><MainButton hint={hint} className="h-[54px] w-[42%]" /></div>
      </div>
    </div>
  );
  if (kind === 'landscape') return (
    <>
      <div className="absolute bottom-0 left-0 grid grid-cols-2 gap-1.5 p-1.5" style={{ width: insets.left, top: 62, paddingLeft: 'max(6px, env(safe-area-inset-left))', paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }}>
        {[...BASICS, ...FLAVORS].map((id) => <Tile key={id} id={id} hint={hint} />)}<DumpButton hint={hint} />
      </div>
      <div className="absolute bottom-0 right-0 flex flex-col gap-2 p-1.5" style={{ width: insets.right, top: 62, paddingRight: 'max(6px, env(safe-area-inset-right))', paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }}>
        <div className="flex rounded-xl bg-maroon/85 p-2"><PotStrip vertical /></div>
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-1.5">{CUPS.map((id) => <Tile key={id} id={id} hint={hint} />)}</div>
        <MainButton hint={hint} className="min-h-[72px] flex-1 flex-col" />
      </div>
    </>
  );
  return (
    <>
      {!touch && <KeyCaps hint={hint} />}
      <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-stretch gap-2" style={{ width: touch ? 'min(98vw, 1060px)' : 'min(94vw, 620px)' }}>
        {touch && <div className="grid flex-[2.1] grid-cols-9 gap-2">{[...BASICS, ...FLAVORS, ...CUPS].map((id) => <Tile key={id} id={id} hint={hint} />)}</div>}
        <div className="board flex flex-1 items-center gap-3 rounded-2xl px-3 py-1.5"><PotStrip /><MainButton hint={hint} keyHint={!touch} className="h-[52px]" />{<DumpButton hint={hint} className="h-[48px] w-[48px]" />}</div>
      </div>
    </>
  );
}

/** Short "why not" messages, right where the thumb already is. */
export function RejectToast() {
  const [msg, setMsg] = useState<{ id: number; text: string } | null>(null);
  const { kind, insets } = useLayout();
  useEffect(() => {
    let timer = 0;
    const off = engine.bus.on((e) => {
      if (e.type !== 'reject') return;
      setMsg({ id: performance.now(), text: e.text });
      clearTimeout(timer);
      timer = window.setTimeout(() => setMsg(null), 1100);
    });
    return () => { off(); clearTimeout(timer); };
  }, []);
  return (
    <div className="pointer-events-none absolute inset-x-0 z-20 flex justify-center" style={{ bottom: kind === 'landscape' ? 14 : insets.bottom + 10 }} role="status">
      <AnimatePresence>{msg && <motion.div key={msg.id} initial={{ y: 14, opacity: 0, scale: 0.8 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }} className="absolute bottom-0 rounded-full bg-raat px-4 py-1.5 text-[16px] font-extrabold">{msg.text}</motion.div>}</AnimatePresence>
    </div>
  );
}
