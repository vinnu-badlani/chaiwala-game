import { useEffect } from 'react';
import { act, KEYS } from '../game/input';
import { engine } from '../game/instance';

export function useKeyboard() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (engine.phase === 'paused') engine.resume();
        else engine.pause();
        return;
      }
      if (engine.phase !== 'playing') return;
      const id = KEYS[e.code];
      if (!id) return;
      e.preventDefault();
      act(id);
    };
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, []);
}
