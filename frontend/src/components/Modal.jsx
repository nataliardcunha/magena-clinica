import { useEffect } from 'react';
import Icon from './Icon.jsx';

// Janela por cima da tela. Fecha com ESC ou clicando fora.
export function Modal({ open, onClose, wide, children }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">{children}</div>
    </div>
  );
}

// Modal de confirmação (cancelar consulta, remover horário, remover cadastro)
export function ConfirmModal({ open, title, text, detail, confirmLabel = 'Confirmar', danger, loading, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose}>
      <div className={`modal-icon ${danger ? 'danger' : ''}`}><Icon name={danger ? 'alert' : 'calendar'} size={28} /></div>
      <h2>{title}</h2>
      {text && <p className="muted center">{text}</p>}
      {detail && <div className="modal-detail">{detail}</div>}
      <div className="modal-actions">
        <button className="btn btn-outline" onClick={onClose} disabled={loading}>Voltar</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={loading}>{loading ? 'Aguarde...' : confirmLabel}</button>
      </div>
    </Modal>
  );
}
