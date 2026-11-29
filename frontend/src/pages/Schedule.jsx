import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import BookingFlow from '../components/BookingFlow.jsx';

export default function Schedule() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  return (
    <div className="page">
      <h1 className="page-title">Agendar consulta</h1><p className="muted">Escolha a especialidade, o dia e o horário.</p>
      <BookingFlow
        initialEspId={params.get('esp')}
        onConfirm={async (slot) => {
          await api.criarConsulta(slot.id);
          toast.success('Consulta agendada com sucesso!');
          nav('/minhas-consultas');
        }}
      />
    </div>
  );
}
