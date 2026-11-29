import { fmtTime } from '../services/format.js';

export default function TimeGrid({ slots = [], selectedId, onSelect }) {
  if (!slots.length) return <div className="empty-box">Escolha a especialidade e o dia para ver os horários.</div>;
  return (
    <div className="time-grid">
      {slots.map((s) => (
        <button type="button" key={s.id} className={`time ${selectedId === s.id ? 'selected' : ''}`} onClick={() => onSelect(s.id)}>{fmtTime(s.inicio)}</button>
      ))}
    </div>
  );
}
