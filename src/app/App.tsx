import { lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { engine, fx } from '../game/instance';
import { installDrag } from '../game/input';
import { useGame } from '../store/gameStore';
import { useSave } from '../store/saveStore';
import { installLayout } from '../hooks/useLayout';
import { useAudio } from '../hooks/useAudio';
import { useKeyboard } from '../hooks/useKeyboard';
import type { ModeId } from '../game/mechanics/types';
import { MainMenu } from '../components/ui/MainMenu';
import { GameHUD } from '../components/ui/GameHUD';
import { Dock, RejectToast } from '../components/ui/Dock';
import { FxOverlay } from '../components/ui/FxOverlay';
import { PauseMenu } from '../components/ui/PauseMenu';
import { GameOverScreen } from '../components/ui/GameOverScreen';
import { HowToPlay } from '../components/ui/HowToPlay';
import { Tutorial, useCoach } from '../components/ui/Tutorial';

// The menu text paints first; the 3D bundle and the painted textures follow once fonts are in.
const GameCanvas = lazy(async () => {
  const wanted = ["40px Shrikhand", "800 40px 'Baloo 2'", "700 40px 'Baloo 2'"];
  const fonts = Promise.all([...wanted.map((f) => document.fonts.load(f, 'Chai ₹')), document.fonts.load("800 40px 'Baloo 2'", 'चाय')]).catch(() => {});
  const [mod] = await Promise.all([import('../game/GameCanvas'), Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))])]);
  return mod;
});

const hasWebGL = () => {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
};

export default function App() {
  const phase = useGame((s) => s.phase);
  const mode = useGame((s) => s.mode);
  const calm = useSave((s) => s.calm);
  const [ready, setReady] = useState(false);
  const [help, setHelp] = useState(false);
  const [webgl] = useState(hasWebGL);
  const coach = useCoach();
  useAudio();
  useKeyboard();
  useEffect(() => installDrag(), []);
  useEffect(() => installLayout(), []);
  useEffect(() => { fx.reduced = calm; document.documentElement.classList.toggle('calm', calm); }, [calm]);

  const play = (m: ModeId) => {
    setHelp(false);
    const { tutorialDone, level } = useSave.getState();
    engine.start(m === 'classic' && !tutorialDone ? 'tutorial' : m, level);
  };
  const restart = () => engine.start(engine.mode, useSave.getState().level);
  const menu = () => engine.toMenu();
  const inRound = phase === 'countdown' || phase === 'playing' || phase === 'paused';

  if (!webgl) return (
    <main className="grid h-full place-items-center bg-maroon p-6 text-center"><div><h1 className="title text-6xl">Chai Wala Rush</h1><p className="mt-8 text-xl">Is browser mein 3D (WebGL 2) band hai. Chrome, Edge, Firefox ya Safari ka naya version try karo.</p></div></main>
  );
  return (
    <main className="absolute inset-0 overflow-hidden">
      <Suspense fallback={null}><GameCanvas onReady={() => setReady(true)} /></Suspense>
      <AnimatePresence>
        {!ready && <motion.div key="load" exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="absolute inset-0 z-50 grid place-items-center bg-maroon"><div className="text-center"><div className="title text-6xl">Chai Wala Rush</div><p className="mt-9 text-[19px]">Paani garam ho raha hai…</p></div></motion.div>}
      </AnimatePresence>
      {ready && phase === 'menu' && <MainMenu onPlay={play} onHelp={() => setHelp(true)} />}
      {inRound && <><GameHUD /><Dock hint={coach} /><RejectToast /></>}
      <FxOverlay />
      {mode === 'tutorial' && inRound && <Tutorial step={coach} onStart={() => engine.start('classic', useSave.getState().level)} />}
      <AnimatePresence>
        {phase === 'paused' && <PauseMenu key="pause" onRestart={restart} onMenu={menu} />}
        {help && phase === 'menu' && <HowToPlay key="help" onClose={() => setHelp(false)} onPractice={() => { setHelp(false); engine.start('tutorial'); }} />}
      </AnimatePresence>
      {phase === 'over' && <GameOverScreen onAgain={restart} onMenu={menu} />}
    </main>
  );
}
