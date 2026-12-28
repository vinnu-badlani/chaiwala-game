import { useEffect, useState } from 'react';

type Doc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type El = HTMLElement & { webkitRequestFullscreen?: () => void };

/**
 * Full screen for the whole page. iPhone Safari has no such API, so there the button explains
 * "Add to Home Screen", which opens the game full screen through the web manifest.
 */
export function useFullscreen() {
  const d = document as Doc;
  const el = document.documentElement as El;
  const current = () => !!(d.fullscreenElement ?? d.webkitFullscreenElement);
  const [on, setOn] = useState(current);
  useEffect(() => {
    const change = () => setOn(current());
    document.addEventListener('fullscreenchange', change);
    document.addEventListener('webkitfullscreenchange', change);
    return () => { document.removeEventListener('fullscreenchange', change); document.removeEventListener('webkitfullscreenchange', change); };
  }, []);

  const supported = !!(el.requestFullscreen ?? el.webkitRequestFullscreen);
  // Opened from the home screen: already full screen, so there is nothing to offer.
  const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && !current();
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);

  const toggle = () => {
    try {
      if (current()) void (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.());
      else void (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}) : el.webkitRequestFullscreen?.());
    } catch { /* refused: stay windowed */ }
  };
  return { on, supported, available: !installed && (supported || ios), toggle };
}
