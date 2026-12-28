import type { ReactNode } from 'react';

const S = ({ children, box = '0 0 32 32' }: { children: ReactNode; box?: string }) => (
  <svg viewBox={box} width="1em" height="1em" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'block' }}>{children}</svg>
);
const O = '#3a1a10';

/** Hand-drawn icon set. One stroke colour, flat fills, so they read at 18 px. */
export const ICONS: Record<string, ReactNode> = {
  water: <S><path d="M16 3c5 7 9 11 9 16a9 9 0 0 1-18 0c0-5 4-9 9-16Z" fill="#46b8e0" stroke={O} strokeWidth="2" /><path d="M11 19a5 5 0 0 0 4 5" stroke="#fff" strokeWidth="2.4" /></S>,
  tea: <S><path d="M3 21c3-1 4-9 10-10s8 6 11 10Z" fill="#6b3417" stroke={O} strokeWidth="2" /><path d="M2 21h24c-1 5-5 7-12 7S3 26 2 21Z" fill="#cfd6dc" stroke={O} strokeWidth="2" /><path d="M25 21c3-1 4-6 4-13" stroke={O} strokeWidth="3" /><circle cx="11" cy="16" r="1.4" fill="#c98a5b" /><circle cx="16" cy="15" r="1.4" fill="#c98a5b" /><circle cx="14" cy="19" r="1.3" fill="#c98a5b" /></S>,
  milk: <S><path d="M10 4h12v5l3 5v13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V14l3-5Z" fill="#fff" stroke={O} strokeWidth="2" /><path d="M8 18h16v6H8z" fill="#46b8e0" /><path d="M10 9h12" stroke={O} strokeWidth="2" /></S>,
  sugar: <S><path d="m16 5 10 5v11l-10 6-10-6V10Z" fill="#fff" stroke={O} strokeWidth="2" /><path d="m6 10 10 6 10-6M16 16v11" stroke={O} strokeWidth="2" /></S>,
  adrak: <S><path d="M4 19c0-5 5-4 7-7s1-7 5-7 4 5 3 7c4-2 9-1 9 4s-5 4-7 6-1 6-5 6-4-3-4-5c-4 2-8 0-8-4Z" fill="#e0b060" stroke={O} strokeWidth="2" /><path d="M12 15c2 0 3 1 3 3M20 16c-1 1-1 2-1 3" stroke={O} strokeWidth="1.6" /></S>,
  elaichi: <S><path d="M3 20C3 11 10 4 18 4c1 9-5 19-13 19Z" fill="#8fc257" stroke={O} strokeWidth="2" /><path d="M7 20c1-6 4-10 8-13" stroke={O} strokeWidth="1.500" /><path d="M14 27c-1-7 6-13 15-13 0 8-6 15-14 15Z" fill="#b2d97a" stroke={O} strokeWidth="2" /><path d="M17 26c2-5 5-7 9-9" stroke={O} strokeWidth="1.500" /></S>,
  masala: <S><path d="M4 16h24c0 7-5 11-12 11S4 23 4 16Z" fill="#c9702e" stroke={O} strokeWidth="2" /><path d="M7 16c2-6 6-9 9-9s7 3 9 9Z" fill="#ff8a2b" stroke={O} strokeWidth="2" /><circle cx="14" cy="12" r="1.2" fill={O} /><circle cx="18.500" cy="13" r="1.200" fill={O} /></S>,
  cutting: <S><path d="M9 11h14l-2 16H11Z" fill="#c47a3a" stroke={O} strokeWidth="2" /><path d="M13 12l1 14M19 12l-1 14" stroke="#fff" strokeOpacity=".6" strokeWidth="1.500" /></S>,
  full: <S><path d="M8 3h16l-2 26H10Z" fill="#c47a3a" stroke={O} strokeWidth="2" /><path d="M8.400 8h15.200" stroke="#ffcf33" strokeWidth="3" /><path d="M13 11l1 16M19 11l-1 16" stroke="#fff" strokeOpacity=".6" strokeWidth="1.500" /></S>,
  flame: <S><path d="M16 3c1 6 8 9 8 16a8 8 0 0 1-16 0c0-4 2-6 4-9 0 3 1 4 2 5 1-4 0-8 2-12Z" fill="#2f8bff" stroke={O} strokeWidth="2" /><path d="M16 18c2 2 3 4 3 5a3 3 0 0 1-6 0c0-2 2-3 3-5Z" fill="#d8f3ff" /></S>,
  pour: <S><path d="M4 7h16l-3 9H7Z" fill="#dfe5ea" stroke={O} strokeWidth="2" /><path d="M20 8c5 0 5 4 5 9" stroke="#c47a3a" strokeWidth="3.500" /><path d="M20 20h10l-1.500 9h-7Z" fill="#c47a3a" stroke={O} strokeWidth="2" /></S>,
  dump: <S><path d="M7 10h18l-2 18H9Z" fill="#9aa1a8" stroke={O} strokeWidth="2" /><path d="M4 10h24M12 10V6h8v4M13 15v8M19 15v8" stroke={O} strokeWidth="2" /></S>,
  biscuit: <S><circle cx="16" cy="16" r="12" fill="#e8a94f" stroke={O} strokeWidth="2" /><circle cx="16" cy="16" r="7.5" stroke="#b9772a" strokeWidth="1.8" /><circle cx="13" cy="14" r="1.3" fill={O} /><circle cx="19" cy="14" r="1.3" fill={O} /><circle cx="16" cy="19" r="1.3" fill={O} /></S>,
  expand: <S><path d="M5 12V5h7M20 5h7v7M27 20v7h-7M12 27H5v-7" stroke="currentColor" strokeWidth="3.6" /></S>,
  shrink: <S><path d="M12 5v7H5M27 12h-7V5M20 27v-7h7M5 20h7v7" stroke="currentColor" strokeWidth="3.6" /></S>,
  gear: <S><circle cx="16" cy="16" r="9" stroke="currentColor" strokeWidth="5" /><path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l4 4M22 22l4 4M26 6l-4 4M10 22l-4 4" stroke="currentColor" strokeWidth="3.6" /></S>,
  coin: <S><circle cx="16" cy="16" r="12" fill="#ffcf33" stroke={O} strokeWidth="2" /><path d="M11 10h10M11 14h10M12 10h3a4 4 0 0 1 0 8h-3l7 6" stroke={O} strokeWidth="2" /></S>,
  pause: <S><path d="M10 7v18M22 7v18" stroke="currentColor" strokeWidth="5" /></S>,
  sound: <S><path d="M5 12v8h5l7 6V6l-7 6Z" fill="currentColor" /><path d="M21 11c2 3 2 7 0 10M25 8c4 5 4 11 0 16" stroke="currentColor" strokeWidth="2.600" /></S>,
  mute: <S><path d="M5 12v8h5l7 6V6l-7 6Z" fill="currentColor" /><path d="m21 12 8 8m0-8-8 8" stroke="currentColor" strokeWidth="2.600" /></S>,
  pay: <S><rect x="6" y="7" width="20" height="18" rx="4" fill="currentColor" /><path d="M11 12h10M11 15.500h10M12 12h2.500a3 3 0 0 1 0 6H12l5 4" stroke="#fff" strokeWidth="1.800" /></S>,
  lock: <S><rect x="7" y="14" width="18" height="13" rx="3" fill="currentColor" /><path d="M11 14v-4a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="3" /></S>,
  heart: <S><path d="M16 27C4 19 4 12 7 8.500S14 7 16 11c2-4 6-6 9-2.500S28 19 16 27Z" fill="#ff3860" stroke={O} strokeWidth="2" /></S>,
  tick: <S><path d="m7 17 6 6L25 9" stroke="currentColor" strokeWidth="4.500" /></S>,
  star: <S><path d="m16 3 4 9 9 1-7 6 2 10-8-5-8 5 2-10-7-6 9-1Z" fill="#ffcf33" stroke={O} strokeWidth="2" /></S>,
  hand: <S><path d="M12 29c-3-3-6-6-7-9 0-2 2-3 4-1l2 2V7a2.400 2.400 0 0 1 5 0v7a2.200 2.200 0 0 1 4 0 2.200 2.200 0 0 1 4 1 2 2 0 0 1 3 2v5c0 4-3 7-6 7Z" fill="#ffdfb8" stroke={O} strokeWidth="2" /></S>,
};
export const Icon = ({ name, className = '' }: { name: string; className?: string }) => <span className={className}>{ICONS[name]}</span>;

export const LABEL: Record<string, string> = {
  water: 'Paani', tea: 'Patti', milk: 'Doodh', sugar: 'Chini', adrak: 'Adrak', elaichi: 'Elaichi', masala: 'Masala', cutting: 'Cutting', full: 'Full',
};
