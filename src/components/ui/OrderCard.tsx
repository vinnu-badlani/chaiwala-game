import { memo, useRef } from 'react';
import { motion } from 'framer-motion';
import { useGame, type SlotView } from '../../store/gameStore';
import { engine } from '../../game/instance';
import { act, KEY_LABEL } from '../../game/input';
import { SLOT_X, SLOT_Z } from '../../game/mechanics/config';
import { toScreen, view } from '../../game/fx/anchors';
import { useRaf } from '../../hooks/useRaf';
import { useLayout } from '../../hooks/useLayout';
import { DialogueBubble } from './DialogueBubble';
import { Icon, LABEL } from './Icons';
import type { Order, Recipe } from '../../game/mechanics/types';

const SUGAR = ['No chini', 'Chini kam', 'Chini', 'Chini zyada'];

interface Line { icon: string; n: number; label: string; ok: boolean; over: boolean }
/** The recipe as counts, ticked off live against what is in the patila. */
function lines(o: Order, r: Recipe): Line[] {
  const n = (icon: 'tea' | 'milk' | 'sugar', want: number, label: string): Line => ({ icon, n: want, label, ok: r.water > 0 && r[icon] === want, over: r[icon] > want });
  return [
    n('tea', o.tea, o.tea === 2 ? 'Kadak' : 'Patti'), n('milk', o.milk, 'Doodh'), n('sugar', o.sugar, SUGAR[o.sugar]),
    ...o.flavors.map((f) => ({ icon: f, n: 1, label: LABEL[f], ok: r.flavors.includes(f), over: false })),
  ];
}

export const OrderCard = memo(function OrderCard({ slot }: { slot: number }) {
  const s = useGame((g) => g.slots[slot]);
  const recipe = useGame((g) => g.recipe);
  const kind = useLayout((l) => l.kind);
  const touch = useLayout((l) => l.touch);
  const roomy = kind === 'desktop' || (kind === 'portrait' && innerWidth >= 700);
  const box = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  useRaf(() => {
    const c = engine.atSlot(slot);
    if (box.current) {
      const p = toScreen(SLOT_X[slot], 2.36, SLOT_Z);
      const gap = toScreen(SLOT_X[1], 2, SLOT_Z).x - toScreen(SLOT_X[0], 2, SLOT_Z).x;
      const w = Math.min(roomy ? 184 : 150, Math.max(104, gap - 6));
      const x = Math.min(view.w - w / 2 - 4, Math.max(w / 2 + 4, p.x));
      box.current.style.width = `${w}px`;
      box.current.style.transform = `translate3d(${x - w / 2}px, ${Math.max(p.y, 110)}px, 0) translateY(-100%)`;
    }
    if (bar.current && c) {
      const k = c.patience / c.maxPatience;
      bar.current.style.transform = `scaleX(${k})`;
      bar.current.style.background = k > 0.55 ? '#1fae62' : k > 0.28 ? '#ff9f1c' : '#e02424';
    }
  });
  return (
    <div ref={box} className="absolute left-0 top-0 will-change-transform" style={{ zIndex: 5 }}>
      {s?.here && <Card s={s} slot={slot} recipe={recipe} bar={bar} compact={!roomy} low={kind === 'landscape'} keyHint={!touch} />}
      {s?.here && s.biscuit && (
        <button type="button" data-act={`biscuit-${slot}`} aria-label={`Give ${s.name} a biscuit`}
          onPointerDown={(e) => { e.preventDefault(); act(`biscuit-${slot}`); }} onClick={(e) => { if (e.detail === 0) act(`biscuit-${slot}`); }}
          className="press throb absolute -right-2 top-full z-10 mt-2.5 flex items-center gap-0.5 rounded-full border-0 bg-haldi py-1 pl-1 pr-2 text-[13px] font-extrabold leading-none text-maroon" style={{ boxShadow: '0 4px 0 #8a5a00', touchAction: 'none' }}>
          <Icon name="biscuit" className="text-[24px]" />₹5{!touch && <kbd className="ml-1 rounded bg-maroon px-1 text-[11px] text-malai">B</kbd>}
        </button>
      )}
    </div>
  );
});

function Card({ s, slot, recipe, bar, compact, low, keyHint }: { s: SlotView; slot: number; recipe: Recipe; bar: React.RefObject<HTMLDivElement | null>; compact: boolean; low: boolean; keyHint: boolean }) {
  const o = s.order;
  const bg = s.vip ? '#ffe27a' : s.expert ? '#d8f5e4' : '#fff4dc';
  const angry = s.bubble?.tone === 'angry';
  return (
    <motion.button key={s.id} type="button" data-act={`customer-${slot}`} data-testid={`order-${slot}`} aria-label={`Serve ${s.name}: ${o.title}`}
      initial={{ scale: 0.4, opacity: 0, y: 24 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 520, damping: 24 }}
      onPointerDown={(e) => { e.preventDefault(); act(`customer-${slot}`); }}
      onClick={(e) => { if (e.detail === 0) act(`customer-${slot}`); }}
      className={`tail relative block w-full rounded-2xl border-0 p-0 pb-1 text-left text-maroon ${angry ? 'wiggle' : ''}`}
      style={{ background: bg, ['--card' as string]: bg, boxShadow: `0 0 0 3px ${s.vip ? '#e5186e' : angry ? '#e02424' : '#4a0f1f'}, 0 6px 14px rgb(43 9 19 / .3)`, touchAction: 'none', originY: 1 }}>
      <span className="flex items-center gap-1 rounded-t-2xl px-2 pt-1 text-white" style={{ background: s.vip ? '#e5186e' : s.expert ? '#0c7a43' : '#4a0f1f' }}>
        <Icon name={o.size} className={compact ? 'text-[20px]' : 'text-[26px]'} />
        <span className={`min-w-0 flex-1 font-extrabold leading-[1.05] ${compact ? 'text-[13px]' : 'text-[17px]'}`}>{low && (o.flavors.length || o.tea === 2) ? o.title.replace(/ (Full|Cutting)$/, '') : o.title}</span>
        {keyHint && <kbd className="rounded-md bg-white/20 px-1.5 text-[13px]">{KEY_LABEL[`customer-${slot}`]}</kbd>}
      </span>
      <span className="mx-1.5 mt-1.5 block h-2 overflow-hidden rounded-full bg-black/15"><span ref={bar as React.RefObject<HTMLSpanElement>} className="block h-full origin-left rounded-full" /></span>
      {s.happy ? (
        <span className="block py-1.5 text-center text-[15px] font-extrabold text-hara">Paid!</span>
      ) : (
        <span className={`flex flex-wrap ${low ? 'gap-[3px] px-1 pt-1' : 'gap-1 px-1.5 pt-1.5'} ${compact ? 'text-[13px]' : 'text-[14px]'}`}>
          {lines(o, recipe).map((l) => (
            <span key={l.icon} title={l.label} className={`inline-flex items-center gap-0.5 rounded-lg font-extrabold leading-none ${low ? 'px-0.5 py-px' : 'py-0.5 pl-0.5 pr-1.5'}`}
              style={{ background: l.over ? '#ffc4c4' : l.ok ? '#b9efcd' : '#fff', color: l.over ? '#b3121d' : l.ok ? '#0c5a33' : '#4a0f1f' }}>
              <Icon name={l.icon} className={compact ? 'text-[17px]' : 'text-[21px]'} />{l.n === 0 ? '✕' : l.n}
            </span>
          ))}
        </span>
      )}
      {low ? s.bubble && <span className="pointer-events-none absolute inset-x-[-8px] top-full mt-[64px] overflow-hidden rounded-xl bg-malai/95"><DialogueBubble bubble={s.bubble} /></span> : <DialogueBubble bubble={s.bubble} />}
    </motion.button>
  );
}
