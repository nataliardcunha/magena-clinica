import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { todayKey } from '../services/format.js';

const pad = (n) => String(n).padStart(2, '0');
const firstOf = (key) => { const [y, m] = key.split('-').map(Number); return new Date(y, m - 1, 1); };

// availableDays: Set de 'YYYY-MM-DD' com horários livres. Dias sem horário aparecem como "ocupado".
export default function MonthCalendar({ availableDays, selected, onSelect }) {
  const [view, setView] = useState(() => firstOf(todayKey()));

  useEffect(() => {
    if (!availableDays.size) return;
    const days = [...availableDays].sort();
    const prefix = `${view.getFullYear()}-${pad(view.getMonth() + 1)}`;
    if (!days.some((d) => d.startsWith(prefix))) setView(firstOf(days[0]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableDays]);

  const y = view.getFullYear();
  const m = view.getMonth();
  const offset = new Date(y, m, 1).getDay();
  const total = new Date(y, m + 1, 0).getDate();
  const today = todayKey();
  const cells = [...Array(offset).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  const move = (n) => setView(new Date(y, m + n, 1));

  return (
    <div>
      <div className="cal-head">
        <b>{view.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</b>
        <span><button type="button" className="icon-btn" onClick={() => move(-1)} aria-label="Mês anterior"><Icon name="left" /></button><button type="button" className="icon-btn" onClick={() => move(1)} aria-label="Próximo mês"><Icon name="right" /></button></span>
      </div>
      <div className="cal-grid">
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <span key={i} className="cal-wd">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const key = `${y}-${pad(m + 1)}-${pad(d)}`;
          const wd = new Date(y, m, d).getDay();
          const free = availableDays.has(key);
          const cls = free ? `cal-day free ${selected === key ? 'selected' : ''}` : wd % 6 !== 0 && key > today ? 'cal-day busy' : 'cal-day muted';
          return <button type="button" key={key} className={cls} disabled={!free} onClick={() => onSelect(key)}>{d}</button>;
        })}
      </div>
      <div className="cal-legend"><span><i className="dot free" /> Livre</span><span><i className="dot busy" /> Sem horários</span><span><i className="dot sel" /> Selecionado</span></div>
    </div>
  );
}
