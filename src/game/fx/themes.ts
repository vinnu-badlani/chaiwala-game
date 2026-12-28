import type { ThemeId } from '../../services/progress';

export interface Theme {
  fog: string; sky: string;
  hemi: [string, string, number];
  sun: [string, number];
  back: [string, number];
  env: number;
  /** Brightness of the street lamps, 0 = off. */
  lamps: number;
  rain: boolean;
  /** Bloom [strength, threshold]. */
  bloom: [number, number];
}

export const THEME: Record<ThemeId, Theme> = {
  din: { fog: '#ffcf9a', sky: '#ffffff', hemi: ['#fff1d6', '#a8582f', 1.0], sun: ['#fff0d2', 2.35], back: ['#ffb877', 1.2], env: 0.32, lamps: 0.15, rain: false, bloom: [0.14, 1.25] },
  shaam: { fog: '#70466f', sky: '#8d62a8', hemi: ['#b9a2ff', '#5a2a22', 0.72], sun: ['#ffb070', 1.35], back: ['#ff5f95', 1.5], env: 0.22, lamps: 2.6, rain: false, bloom: [0.3, 1.1] },
  baarish: { fog: '#90a4b0', sky: '#8aa3bb', hemi: ['#dcecf5', '#565650', 0.9], sun: ['#cfe2ee', 0.95], back: ['#9fc4ff', 0.7], env: 0.28, lamps: 1.3, rain: true, bloom: [0.14, 1.3] },
};
