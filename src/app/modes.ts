import type { ModeId } from '../game/mechanics/types';

export const MODES: Record<ModeId, { name: string; short: string; goal: string }> = {
  classic: { name: 'Classic Rush', short: 'Classic', goal: '60 seconds. Jitni chai, utna naam.' },
  endless: { name: 'Endless Tapri', short: 'Endless', goal: '3 galtiyan allowed. Kitna tikoge?' },
  tutorial: { name: 'Practice', short: 'Practice', goal: '' },
  'ch-perfect10': { name: '10 Perfect Cutting', short: 'Perfect', goal: '75 seconds mein 10 perfect cutting chai' },
  'ch-clean5': { name: 'Zero Galti', short: 'Clean', goal: '5 customers, ek bhi galti nahi' },
  'ch-rush10': { name: 'Tufaan', short: 'Orders', goal: '30 seconds mein 10 orders' },
};
export const CHALLENGES: ModeId[] = ['ch-perfect10', 'ch-clean5', 'ch-rush10'];
