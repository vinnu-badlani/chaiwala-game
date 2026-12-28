import { motion } from 'framer-motion';
import { useLayout } from '../../hooks/useLayout';
import { Icon } from './Icons';

const STEPS: [string, string, string][] = [
  ['cutting', 'Glass uthao', 'Cutting ya Full, order card pe dekho.'],
  ['tea', 'Patila bharo', 'Paani pehle. Phir patti, doodh, chini jitni card pe likhi hai.'],
  ['flame', 'Gas on', 'Jhaag upar aaye toh aanch kam karo, warna chai giregi.'],
  ['pour', 'Daalo aur serve karo', 'Glass bharo, phir customer ko tap karo.'],
  ['star', 'Pro tip', 'Ek patila mein 4 cutting. Same order ho toh dobara mat banao, chini baad mein bhi daal sakte ho!'],
];

export function HowToPlay({ onClose, onPractice }: { onClose: () => void; onPractice: () => void }) {
  const touch = useLayout((l) => l.touch);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-40 overflow-auto bg-raat/80 p-3" role="dialog" aria-label="How to play">
      <div className="grid min-h-full place-items-center">
        <motion.div initial={{ scale: 0.88 }} animate={{ scale: 1 }} className="board w-full max-w-[560px] rounded-3xl p-4">
          <h2 className="font-display m-0 mb-3 text-[32px] leading-none text-haldi">Kaise khelein?</h2>
          <ol className="m-0 grid list-none gap-2 p-0">
            {STEPS.map(([icon, t, d]) => (
              <li key={t} className="flex items-center gap-3 rounded-2xl bg-malai px-3 py-1.5 text-maroon"><Icon name={icon} className="text-[38px]" /><span className="min-w-0"><b className="block text-[17px] font-extrabold leading-tight">{t}</b><span className="block text-[15px] leading-snug">{d}</span></span></li>
            ))}
          </ol>
          {!touch && <p className="mb-0 mt-3 text-[15px] leading-snug">Keys: <b>W</b> paani, <b>T</b> patti, <b>D</b> doodh, <b>S</b> chini, <b>A E M</b> flavours, <b>C F</b> glass, <b>Space</b> gas or pour, <b>1 2 3</b> serve, <b>X</b> phenko, <b>P</b> pause. Drag and drop works too.</p>}
          <p className="mb-0 mt-2 text-[13px] opacity-80">Hindi voices made with elevenlabs.io</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button type="button" onClick={onClose} className="btn-side press rounded-2xl border-0 py-2.5 text-[18px] font-extrabold">Samajh gaya</button>
            <button type="button" data-testid="practice" onClick={onPractice} className="press rounded-2xl border-0 bg-gulabi py-2.5 text-[18px] font-extrabold" style={{ boxShadow: '0 5px 0 #8d0b41' }}>Practice karo</button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
