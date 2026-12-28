import { useEffect } from 'react';
import { audio } from '../audio/AudioEngine';
import { announcer } from '../audio/announcer';
import { engine } from '../game/instance';
import { useSave } from '../store/saveStore';

/** Wires sound to the game once. The audio context itself waits for the first tap. */
export function useAudio() {
  useEffect(() => {
    audio.preload();
    const off = engine.bus.on((e) => {
      if (e.type === 'round-start') announcer.clear();
      audio.onEvent(e);
    });
    const offSave = useSave.subscribe(() => audio.applySettings());
    const unlock = () => audio.unlock();
    addEventListener('pointerdown', unlock);
    addEventListener('keydown', unlock);
    const vis = () => (document.hidden ? audio.suspend() : audio.resume());
    document.addEventListener('visibilitychange', vis);
    return () => {
      off(); offSave();
      removeEventListener('pointerdown', unlock);
      removeEventListener('keydown', unlock);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);
}
