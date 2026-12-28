import { useGame } from '../../store/gameStore';
import { engine } from '../instance';
import { Customer } from './Customer';

export function CustomerQueue() {
  const ids = useGame((s) => s.customerIds);
  return (
    <>
      {ids.split(',').filter(Boolean).map((id) => {
        const c = engine.customers.find((k) => k.id === Number(id));
        return c ? <Customer key={id} c={c} /> : null;
      })}
    </>
  );
}
