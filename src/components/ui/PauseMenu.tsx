import { motion } from 'framer-motion';
import { engine } from '../../game/instance';
import { Toggles } from './Toggles';

export function PauseMenu({ onRestart, onMenu }: { onRestart: () => void; onMenu: () => void }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-40 overflow-auto bg-raat/75 p-3" role="dialog" aria-label="Paused">
      <div className="grid min-h-full place-items-center">
        <div className="board w-full max-w-[380px] rounded-3xl p-4">
          <h2 className="font-display m-0 text-center text-[42px] leading-none text-haldi">Chai Break</h2>
          <p className="mb-3 mt-1 text-center text-[16px]">Customers ruk gaye. Aaram se.</p>
          <div className="grid gap-2.5">
            <button type="button" autoFocus data-testid="resume" onClick={() => engine.resume()} className="btn-play press font-display rounded-2xl py-2.5 text-[28px] leading-none">Resume</button>
            <Toggles labels />
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" data-testid="restart" onClick={onRestart} className="btn-side press rounded-2xl border-0 py-2.5 text-[17px] font-extrabold">Restart</button>
              <button type="button" data-testid="quit" onClick={onMenu} className="btn-side press rounded-2xl border-0 py-2.5 text-[17px] font-extrabold">Main Menu</button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
