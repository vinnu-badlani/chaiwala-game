import { create } from 'zustand';

export type LayoutKind = 'desktop' | 'portrait' | 'landscape';
export interface Layout { kind: LayoutKind; touch: boolean; insets: { top: number; left: number; right: number; bottom: number } }

function measure(): Layout {
  const w = innerWidth, h = innerHeight;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const kind: LayoutKind = w / h < 0.95 ? 'portrait' : h < 560 ? 'landscape' : 'desktop';
  const touch = coarse || kind !== 'desktop';
  if (kind === 'portrait') {
    const dock = Math.min(250, Math.max(200, h * 0.27));
    return { kind, touch, insets: { top: Math.min(250, Math.max(212, h * 0.285)), left: 0, right: 0, bottom: dock } };
  }
  if (kind === 'landscape') return { kind, touch, insets: { top: h * 0.33, left: 138, right: 138, bottom: 4 } };
  return { kind, touch, insets: { top: Math.min(290, h * 0.31), left: 0, right: 0, bottom: touch ? 118 : 74 } };
}

export const useLayout = create<Layout>(() => measure());

export function installLayout() {
  const on = () => useLayout.setState(measure());
  addEventListener('resize', on);
  addEventListener('orientationchange', on);
  return () => { removeEventListener('resize', on); removeEventListener('orientationchange', on); };
}
