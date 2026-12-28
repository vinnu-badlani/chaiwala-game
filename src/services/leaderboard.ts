import type { ModeId } from '../game/mechanics/types';

export interface ScoreEntry { name: string; score: number; served: number; mode: ModeId; at: string }

/**
 * The seam for an online leaderboard. The game only ever talks to this interface.
 * To go live with Supabase, write a class with these two methods and swap the export below.
 */
export interface Leaderboard {
  submit(entry: ScoreEntry): Promise<void>;
  top(mode: ModeId, limit: number): Promise<ScoreEntry[]>;
}

const KEY = 'chai-wala-rush:scores';

class LocalLeaderboard implements Leaderboard {
  private read(): ScoreEntry[] {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) ?? '[]');
      return Array.isArray(d) ? d : [];
    } catch { return []; }
  }
  async submit(entry: ScoreEntry) {
    const all = [...this.read(), entry].sort((a, b) => b.score - a.score).slice(0, 50);
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* not saved */ }
  }
  async top(mode: ModeId, limit: number) {
    return this.read().filter((e) => e.mode === mode).slice(0, limit);
  }
}

export const leaderboard: Leaderboard = new LocalLeaderboard();
