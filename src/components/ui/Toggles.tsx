import { useSave } from '../../store/saveStore';
import { Icon } from './Icons';

/** Game sound and payment voice are separate switches, everywhere they appear. */
export function Toggles({ labels = false }: { labels?: boolean }) {
  const { sound, voice, calm } = useSave();
  const list = [
    { key: 'sound', on: sound, icon: sound ? 'sound' : 'mute', name: 'Game sounds', flip: () => useSave.setState({ sound: !sound }) },
    { key: 'voice', on: voice, icon: 'pay', name: 'Payment voice', flip: () => useSave.setState({ voice: !voice }) },
    ...(labels ? [{ key: 'calm', on: !calm, icon: 'star', name: 'Shake and flash', flip: () => useSave.setState({ calm: !calm }) }] : []),
  ];
  return (
    <div className={labels ? 'grid gap-2' : 'flex gap-2'}>
      {list.map((t) => (
        <button key={t.key} type="button" role="switch" aria-checked={t.on} aria-label={t.name} data-testid={`toggle-${t.key}`} onClick={t.flip}
          className={`press relative flex items-center rounded-2xl border-0 ${labels ? 'gap-3 px-3 py-2.5' : 'h-12 w-12 justify-center'}`}
          style={{ background: t.on ? '#fff4dc' : '#7d5a55', color: t.on ? '#4a0f1f' : '#fff4dc', boxShadow: '0 4px 0 rgb(43 9 19 / .5)' }}>
          <Icon name={t.icon} className="text-[26px]" />
          {labels && <span className="flex-1 text-left text-[17px] font-extrabold">{t.name}</span>}
          {labels && <span className="text-[15px] font-extrabold">{t.on ? 'ON' : 'OFF'}</span>}
          {!labels && !t.on && <span className="absolute h-[3px] w-9 rotate-[-45deg] rounded bg-malai" />}
        </button>
      ))}
    </div>
  );
}
