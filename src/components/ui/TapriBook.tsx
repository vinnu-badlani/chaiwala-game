import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useSave } from '../../store/saveStore';
import { leaderboard, type ScoreEntry } from '../../services/leaderboard';
import { ACHIEVEMENTS, dailyFor, dayKey, RECIPES, THEMES } from '../../services/progress';
import { LEVELS, type Level } from '../../game/mechanics/config';
import { audio } from '../../audio/AudioEngine';
import { Toggles } from './Toggles';
import { Icon } from './Icons';

export type Page = 'scores' | 'book' | 'settings';
const TABS: [Page, string][] = [['scores', 'High Scores'], ['book', 'Tapri Book'], ['settings', 'Settings']];

function Choice<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: { id: T; name: string; locked?: string }[]; onPick: (v: T) => void }) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-1.5 p-0 text-[15px] font-extrabold text-haldi">{label}</legend>
      <div className="grid grid-cols-3 gap-2">
        {options.map((o) => (
          <button key={o.id} type="button" data-testid={`pick-${o.id}`} disabled={!!o.locked} aria-pressed={value === o.id} onClick={() => { audio.click(); onPick(o.id); }}
            className="press rounded-2xl border-0 px-1 py-2 text-[15px] font-extrabold leading-tight disabled:opacity-60"
            style={{ background: value === o.id ? '#e5186e' : '#fff4dc', color: value === o.id ? '#fff' : '#4a0f1f', boxShadow: '0 4px 0 rgb(43 9 19 / .5)' }}>
            {o.name}{o.locked && <span className="block text-[12px]">{o.locked}</span>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Scores() {
  const [rows, setRows] = useState<ScoreEntry[] | null>(null);
  useEffect(() => { void leaderboard.top('classic', 8).then(setRows); }, []);
  if (!rows) return null;
  if (!rows.length) return <p className="m-0 text-center text-[17px]">Abhi koi score nahi. Ek round khelo!</p>;
  return (
    <ol className="m-0 grid list-none gap-1.5 p-0" data-testid="scores">
      {rows.map((e, i) => (
        <li key={e.at + i} className="flex items-baseline gap-3 rounded-xl bg-malai px-3 py-1 text-maroon">
          <span className="font-display w-6 text-[20px]">{i + 1}</span>
          <span className="font-display flex-1 text-[24px] leading-none">{e.score.toLocaleString('en-IN')}</span>
          <span className="text-[14px] font-extrabold">{e.served} chai</span>
          <span className="text-[13px]">{new Date(e.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
        </li>
      ))}
    </ol>
  );
}

function Book() {
  const have = useSave((s) => s.achievements);
  const recipes = useSave((s) => s.recipes);
  const dailyDone = useSave((s) => s.dailyDone);
  const wins = useSave((s) => s.dailyWins);
  const today = dayKey();
  return (
    <div className="grid gap-3">
      <div className="rounded-2xl bg-gulabi px-3 py-2">
        <div className="text-[13px] font-extrabold">Aaj ka challenge {wins > 0 && `· ${wins} jeete`}</div>
        <div className="text-[17px] font-extrabold leading-tight">{dailyFor(today).label} {dailyDone === today && '✓ Done!'}</div>
      </div>
      <h3 className="m-0 text-[15px] font-extrabold text-haldi">Achievements {have.length}/{ACHIEVEMENTS.length}</h3>
      <ul className="m-0 grid list-none grid-cols-2 gap-1.5 p-0">
        {ACHIEVEMENTS.map((a) => {
          const on = have.includes(a.id);
          return <li key={a.id} className="flex items-center gap-1.5 rounded-xl px-2 py-1 leading-tight" style={{ background: on ? '#fff4dc' : 'rgb(255 244 220 / .14)', color: on ? '#4a0f1f' : '#fff4dc' }}><Icon name={on ? 'star' : 'lock'} className="text-[20px]" /><span className="min-w-0"><b className="block text-[14px]">{a.name}</b><span className="block text-[12px]">{a.goal}</span></span></li>;
        })}
      </ul>
      <h3 className="m-0 text-[15px] font-extrabold text-haldi">Recipes served {recipes.length}/{RECIPES.length}</h3>
      <ul className="m-0 grid list-none grid-cols-2 gap-1.5 p-0">
        {RECIPES.map((x) => <li key={x.id} className="rounded-xl px-2 py-1 leading-tight" style={{ background: recipes.includes(x.id) ? '#b9efcd' : 'rgb(255 244 220 / .14)', color: recipes.includes(x.id) ? '#0c5a33' : '#fff4dc' }}><b className="block text-[14px]">{recipes.includes(x.id) && '✓ '}{x.name}</b><span className="block text-[12px]">{x.how}</span></li>)}
      </ul>
    </div>
  );
}

function Settings() {
  const { level, theme, quality, achievements } = useSave();
  return (
    <div className="grid gap-4">
      <Choice<Level> label={`Difficulty: ${LEVELS[level].hint}`} value={level} onPick={(v) => useSave.setState({ level: v })}
        options={(Object.keys(LEVELS) as Level[]).map((id) => ({ id, name: LEVELS[id].name }))} />
      <Choice label="Tapri theme" value={theme} onPick={(v) => useSave.setState({ theme: v })}
        options={THEMES.map((t) => ({ id: t.id, name: t.name, locked: achievements.length < t.need ? `${t.need} achievements` : undefined }))} />
      <Choice label="Graphics" value={quality} onPick={(v) => useSave.setState({ quality: v })}
        options={[{ id: 'auto', name: 'Auto' }, { id: 'high', name: 'High' }, { id: 'low', name: 'Low (fast)' }]} />
      <Toggles labels />
    </div>
  );
}

export function TapriBook({ page, onPage, onClose }: { page: Page; onPage: (p: Page) => void; onClose: () => void }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-20 grid place-items-center overflow-auto bg-raat/75 p-3" onClick={onClose}>
      <motion.div initial={{ scale: 0.86, y: 24 }} animate={{ scale: 1, y: 0 }} className="board flex max-h-[94dvh] w-full max-w-[500px] flex-col gap-3 rounded-3xl p-4" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={TABS.find((t) => t[0] === page)![1]}>
        <div className="grid grid-cols-3 gap-2" role="tablist">
          {TABS.map(([id, name]) => <button key={id} type="button" role="tab" data-testid={`tab-${id}`} aria-selected={page === id} onClick={() => onPage(id)} className="press rounded-xl border-0 py-1.5 text-[15px] font-extrabold" style={{ background: page === id ? '#ffb703' : 'rgb(255 244 220 / .16)', color: page === id ? '#4a0f1f' : '#fff4dc' }}>{name}</button>)}
        </div>
        <div className="min-h-0 overflow-auto pb-1">{page === 'scores' ? <Scores /> : page === 'book' ? <Book /> : <Settings />}</div>
        <button type="button" data-testid="close-book" onClick={onClose} className="press w-full shrink-0 rounded-2xl border-0 bg-gulabi py-2.5 text-[18px] font-extrabold">Wapas</button>
      </motion.div>
    </motion.div>
  );
}
