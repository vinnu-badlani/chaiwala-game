import { create } from 'zustand';
import type { RoundResult } from '../game/engine';
import type { ModeId } from '../game/mechanics/types';
import { LEVELS, type Level } from '../game/mechanics/config';
import { ACHIEVEMENTS, dailyFor, dailyValue, dayKey, RECIPES, THEMES, type ThemeId } from '../services/progress';

const KEY = 'chai-wala-rush:v1';

export interface Save {
  best: Partial<Record<ModeId, number>>;
  games: number;
  chai: number;
  coins: number;
  sound: boolean;
  voice: boolean;
  calm: boolean;
  tutorialDone: boolean;
  endless: boolean;
  won: ModeId[];
  level: Level;
  theme: ThemeId;
  quality: Quality;
  achievements: string[];
  recipes: string[];
  /** The last day the daily challenge was beaten, and how many times ever. */
  dailyDone: string;
  dailyWins: number;
}
export type Quality = 'auto' | 'high' | 'low';

const prefersCalm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const fresh = (): Save => ({ best: {}, games: 0, chai: 0, coins: 0, sound: true, voice: true, calm: prefersCalm(), tutorialDone: false, endless: false, won: [], level: 'normal', theme: 'din', quality: 'auto', achievements: [], recipes: [], dailyDone: '', dailyWins: 0 });
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);

/** Storage can be blocked, empty or damaged. The game must start anyway. */
function load(): Save {
  const f = fresh();
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!d || typeof d !== 'object') return f;
    return {
      best: d.best && typeof d.best === 'object' ? d.best : {},
      games: num(d.games), chai: num(d.chai), coins: num(d.coins),
      sound: d.sound !== false, voice: d.voice !== false, calm: typeof d.calm === 'boolean' ? d.calm : f.calm,
      tutorialDone: d.tutorialDone === true, endless: d.endless === true, won: Array.isArray(d.won) ? d.won : [],
      level: d.level in LEVELS ? d.level : 'normal', theme: THEMES.some((t) => t.id === d.theme) ? d.theme : 'din',
      quality: d.quality === 'high' || d.quality === 'low' ? d.quality : 'auto',
      achievements: list(d.achievements), recipes: list(d.recipes), dailyDone: typeof d.dailyDone === 'string' ? d.dailyDone : '', dailyWins: num(d.dailyWins),
    };
  } catch {
    return f;
  }
}

export const useSave = create<Save>(load);
useSave.subscribe((s) => {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play on without saving */ }
});

export interface Banked { isBest: boolean; awards: string[] }

/** Banks a finished round: best score, totals, achievements, recipe stamps and the daily challenge. */
export function recordRound(r: RoundResult, today = dayKey()): Banked {
  const s = useSave.getState();
  const old = s.best[r.mode] ?? 0;
  const isBest = r.score > old;
  const totals = { games: s.games + 1, chai: s.chai + r.served, coins: s.coins + r.coins };
  const awards: string[] = [];
  const earned = ACHIEVEMENTS.filter((a) => !s.achievements.includes(a.id) && a.test(r, totals));
  awards.push(...earned.map((a) => a.name));
  const stamps = RECIPES.filter((x) => !s.recipes.includes(x.id) && r.recipes.some(x.match));
  if (stamps.length) awards.push(`${stamps.length} new recipe${stamps.length > 1 ? 's' : ''}`);
  const achievements = [...s.achievements, ...earned.map((a) => a.id)];
  awards.push(...THEMES.filter((t) => t.need > s.achievements.length && t.need <= achievements.length).map((t) => `Theme: ${t.name}`));
  const daily = dailyFor(today);
  const dailyWon = r.mode === 'classic' && s.dailyDone !== today && dailyValue(daily, r) >= daily.goal;
  if (dailyWon) awards.push('Daily challenge done');
  useSave.setState({
    ...totals,
    best: isBest ? { ...s.best, [r.mode]: r.score } : s.best,
    endless: s.endless || r.mode === 'classic',
    won: r.won && !s.won.includes(r.mode) ? [...s.won, r.mode] : s.won,
    achievements,
    recipes: [...s.recipes, ...stamps.map((x) => x.id)],
    dailyDone: dailyWon ? today : s.dailyDone,
    dailyWins: s.dailyWins + (dailyWon ? 1 : 0),
  });
  return { isBest, awards };
}
