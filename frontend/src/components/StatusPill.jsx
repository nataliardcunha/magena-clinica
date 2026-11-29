const LABEL = { AGENDADA: 'Agendada', CANCELADA: 'Cancelada', FALTOU: 'Faltou' };
export default function StatusPill({ status }) {
  return <span className={`pill pill-${status}`}>{LABEL[status] ?? status}</span>;
}
export const Legend = () => (
  <div className="legend"><b>Legenda:</b>{Object.keys(LABEL).map((s) => <StatusPill key={s} status={s} />)}</div>
);
