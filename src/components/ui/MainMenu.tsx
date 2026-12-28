import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSave } from '../../store/saveStore';
import { useLayout } from '../../hooks/useLayout';
import { audio } from '../../audio/AudioEngine';
import { CHALLENGES, MODES } from '../../app/modes';
import type { ModeId } from '../../game/mechanics/types';
import { Toggles } from './Toggles';
import { Icon } from './Icons';
import { AdSlot } from './AdSlot';
import { TapriBook, type Page } from './TapriBook';

export function MainMenu({ onPlay, onHelp }: { onPlay: (m: ModeId) => void; onHelp: () => void }) {
  const save = useSave();
  const kind = useLayout((l) => l.kind);
  const [modes, setModes] = useState(false);
  const [page, setPage] = useState<Page | null>(null);
  const best = save.best.classic ?? 0;
  const side = kind !== 'portrait';
  // Only where there is clear room away from the buttons.
  const [roomForAd] = useState(() => innerWidth >= 1100 && innerHeight >= 650);
  return (
    <div className={`absolute inset-0 z-10 flex ${side ? 'items-center' : 'flex-col justify-between'}`} style={{ padding: 'max(18px, env(safe-area-inset-top)) max(18px, env(safe-area-inset-right)) max(20px, env(safe-area-inset-bottom)) max(18px, env(safe-area-inset-left))', background: side ? 'linear-gradient(90deg, rgb(74 15 31 / .82), rgb(74 15 31 / .5) 38%, transparent 58%)' : 'linear-gradient(rgb(74 15 31 / .72), transparent 34%, transparent 58%, rgb(74 15 31 / .82))' }}>
      <div className={side ? `flex flex-col ${kind === 'landscape' ? 'gap-3 pl-3' : 'gap-7 pl-[5vw]'}` : 'contents'}>
        <motion.div initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 15 }} className={side ? '' : 'pt-4 text-center'}>
          <h1 className="title m-0" style={{ fontSize: kind === 'landscape' ? 46 : side ? 'min(9.4vw, 17vh, 136px)' : 'clamp(50px, 15.2vw, 110px)' }}>{side ? <>Chai <br />Wala <br />Rush</> : <>Chai Wala <br />Rush</>}</h1>
          <p className={`mb-0 mt-5 font-extrabold leading-tight ${kind === 'landscape' ? 'mt-3 text-[16px]' : 'text-[clamp(18px,2vw,25px)]'}`}>60 Seconds. Unlimited Chai.</p>
        </motion.div>

        <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.12, type: 'spring', stiffness: 160, damping: 17 }} className={`flex flex-col ${kind === 'landscape' ? 'gap-2' : 'gap-3'} ${side ? 'w-[min(430px,44vw)]' : 'mx-auto w-full max-w-[460px]'}`}>
          <button type="button" data-testid="play" onClick={() => { audio.click(); onPlay('classic'); }} className={`btn-play press font-display w-full rounded-[26px] leading-none text-white ${kind === 'landscape' ? 'py-3 text-[34px]' : 'py-5 text-[46px]'}`}>Play Now</button>
          <div className={`grid ${kind === 'landscape' ? 'grid-cols-4 gap-2 [&>button]:!px-1 [&>button]:!py-1.5 [&>button]:!text-[13px] [&>button]:leading-tight' : 'grid-cols-2 gap-3'}`}>
            <button type="button" data-testid="help" onClick={() => { audio.click(); onHelp(); }} className="btn-side press rounded-2xl border-0 py-2.5 text-[18px] font-extrabold">How to Play</button>
            <button type="button" data-testid="modes" onClick={() => { audio.click(); setModes(true); }} className="btn-side press rounded-2xl border-0 py-2.5 text-[18px] font-extrabold">Game Modes</button>
            {([['scores', 'High Scores'], ['book', 'Tapri Book']] as const).map(([id, name]) => (
              <button key={id} type="button" data-testid={id} onClick={() => { audio.click(); setPage(id); }} className="btn-side press rounded-2xl border-0 py-2.5 text-[18px] font-extrabold">{name}</button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-extrabold leading-tight">
              <Icon name="star" className="text-[38px]" />
              <div><div className="text-[14px]">Best Score</div><div className="font-display text-[26px] leading-none" data-testid="best">{best.toLocaleString('en-IN')}</div></div>
            </div>
            {save.games > 0 && kind !== 'landscape' && innerWidth >= 480 && <div className="text-right text-[14px] font-extrabold leading-snug">{save.chai.toLocaleString('en-IN')} chai served<br />₹{save.coins.toLocaleString('en-IN')} kamaaye</div>}
            <div className="flex gap-2">
              <Toggles />
              <button type="button" data-testid="settings" aria-label="Settings" onClick={() => { audio.click(); setPage('settings'); }} className="press grid h-12 w-12 place-items-center rounded-2xl border-0 bg-malai text-[26px] text-maroon" style={{ boxShadow: '0 4px 0 rgb(43 9 19 / .5)' }}><Icon name="gear" /></button>
            </div>
          </div>
          <nav aria-label="More" className={`flex justify-center gap-4 text-[13px] font-extrabold leading-none ${kind === 'landscape' ? '-mt-1' : ''}`}>
            <a href="/how-to-play/" className="text-malai underline">Game guide</a>
            <a href="https://playfuddu.in/" className="text-malai underline">More games on PlayFuddu</a>
          </nav>
        </motion.div>
      </div>

      {roomForAd && kind === 'desktop' && <AdSlot unit="main" height={90} className="absolute bottom-4 right-6 w-[min(728px,48vw)]" />}

      <AnimatePresence>
        {page && <TapriBook key="book" page={page} onPage={setPage} onClose={() => setPage(null)} />}
        {modes && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-20 grid place-items-center overflow-auto bg-raat/75 p-3" onClick={() => setModes(false)}>
            <motion.div initial={{ scale: 0.86, y: 24 }} animate={{ scale: 1, y: 0 }} className="board w-full max-w-[480px] rounded-3xl p-4" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Game modes">
              <h2 className="font-display m-0 mb-3 text-[32px] leading-none text-haldi">Game Modes</h2>
              <div className="grid gap-2.5">
                {(['classic', 'endless', ...CHALLENGES] as ModeId[]).map((m) => {
                  const locked = m === 'endless' && !save.endless;
                  return (
                    <button key={m} type="button" data-testid={`mode-${m}`} disabled={locked} onClick={() => { audio.click(); setModes(false); onPlay(m); }} className="btn-side press flex items-center gap-3 rounded-2xl border-0 px-3.5 py-2 text-left disabled:opacity-60">
                      <span className="min-w-0 flex-1"><span className="block text-[19px] font-extrabold leading-tight">{MODES[m].name}</span><span className="block text-[14px] leading-tight">{locked ? 'Ek Classic round khelo, phir khulega' : MODES[m].goal}</span></span>
                      {locked ? <Icon name="lock" className="text-[26px]" /> : save.won.includes(m) ? <span className="rounded-full bg-hara px-2.5 py-1 text-[14px] font-extrabold text-white">Jeeta!</span> : !m.startsWith('ch-') && save.best[m] ? <span className="font-display text-[20px]">{save.best[m]!.toLocaleString('en-IN')}</span> : null}
                    </button>
                  );
                })}
              </div>
              <button type="button" onClick={() => setModes(false)} className="press mt-3 w-full rounded-2xl border-0 bg-gulabi py-2.5 text-[18px] font-extrabold">Wapas</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
