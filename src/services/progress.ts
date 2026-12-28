import type { RoundResult } from '../game/engine';

/** Achievements, the daily challenge, the recipe book and theme unlocks. Pure rules, no storage. */

export interface Totals { games: number; chai: number; coins: number }

export const ACHIEVEMENTS: { id: string; name: string; goal: string; test: (r: RoundResult, t: Totals) => boolean }[] = [
  { id: 'first', name: 'Bohni', goal: 'Serve your first chai', test: (r) => r.served >= 1 },
  { id: 'combo5', name: 'Dhamaka', goal: 'Reach a 5 combo', test: (r) => r.bestCombo >= 5 },
  { id: 'combo10', name: 'Chai God', goal: 'Reach a 10 combo', test: (r) => r.bestCombo >= 10 },
  { id: 'clean', name: 'Saaf Hisaab', goal: '8+ chai with no wrong order', test: (r) => r.served >= 8 && r.wrong === 0 },
  { id: 'loyal', name: 'Koi Nahi Gaya', goal: '8+ chai and nobody walks off', test: (r) => r.served >= 8 && r.left === 0 },
  { id: 'fast', name: 'Bijli', goal: '8+ chai, under 7 s average wait', test: (r) => r.served >= 8 && r.avgServe < 7 },
  { id: 'rich', name: 'Gulla Full', goal: 'Earn ₹300 in one round', test: (r) => r.coins >= 300 },
  { id: 'biscuit', name: 'Biscuit Partner', goal: 'Hand out 3 biscuits in one round', test: (r) => r.biscuits >= 3 },
  { id: 'ustaad', name: 'Ustaad Ji', goal: '12 chai on Ustaad level', test: (r) => r.level === 'ustaad' && r.served >= 12 },
  { id: 'century', name: 'Sau Cup', goal: '100 chai across all rounds', test: (_, t) => t.chai >= 100 },
];

export const RECIPES: { id: string; name: string; how: string; match: (title: string) => boolean }[] = [
  { id: 'cutting', name: 'Cutting Chai', how: 'Small glass, plain', match: (t) => t === 'Cutting' },
  { id: 'normal', name: 'Normal Chai', how: 'Full glass, plain', match: (t) => t === 'Full' },
  { id: 'kadak', name: 'Kadak Chai', how: 'Patti x2', match: (t) => t.includes('Kadak') },
  { id: 'doodh', name: 'Doodh Chai', how: 'Doodh x2', match: (t) => t.includes('Doodh') },
  { id: 'adrak', name: 'Adrak Chai', how: 'Add adrak', match: (t) => t.includes('Adrak') },
  { id: 'elaichi', name: 'Elaichi Chai', how: 'Add elaichi', match: (t) => t.includes('Elaichi') },
  { id: 'masala', name: 'Masala Chai', how: 'Add masala', match: (t) => t.includes('Masala') },
  { id: 'special', name: 'Special Tapri Chai', how: 'Full glass, all three flavours', match: (t) => t === 'Special Tapri' },
];

export type ThemeId = 'din' | 'shaam' | 'baarish';
export const THEMES: { id: ThemeId; name: string; need: number }[] = [
  { id: 'din', name: 'Subah Ki Dhoop', need: 0 },
  { id: 'shaam', name: 'Shaam Ki Raunak', need: 2 },
  { id: 'baarish', name: 'Baarish Wali Chai', need: 5 },
];

export type DailyKind = 'served' | 'coins' | 'perfect' | 'combo';
export interface Daily { kind: DailyKind; goal: number; label: string }

const DAILIES: Daily[] = [
  { kind: 'served', goal: 14, label: 'Serve 14 chai in one Classic round' },
  { kind: 'coins', goal: 250, label: 'Earn ₹250 in one Classic round' },
  { kind: 'perfect', goal: 10, label: '10 perfect orders in one Classic round' },
  { kind: 'combo', goal: 8, label: 'Reach an 8 combo in Classic' },
];

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Everyone gets the same challenge on the same calendar day. */
export function dailyFor(key: string): Daily {
  const n = [...key].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return DAILIES[n % DAILIES.length];
}

export const dailyValue = (d: Daily, r: RoundResult) =>
  d.kind === 'served' ? r.served : d.kind === 'coins' ? r.coins : d.kind === 'perfect' ? r.perfect : r.bestCombo;
