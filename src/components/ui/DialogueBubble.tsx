import { AnimatePresence, motion } from 'framer-motion';
import type { Bubble } from '../../game/customers/CustomerAI';

export function DialogueBubble({ bubble }: { bubble: Bubble | null }) {
  return (
    <AnimatePresence initial={false}>
      {bubble && (
        <motion.p key={bubble.text} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.16 }}
          className="m-0 overflow-hidden text-center text-[13px] font-extrabold leading-tight max-sm:text-[12px]"
          style={{ color: bubble.tone === 'angry' ? '#b3121d' : bubble.tone === 'happy' ? '#0c7a43' : '#e5186e' }}>
          <span className="block px-1.5 py-1">{bubble.text}</span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}
