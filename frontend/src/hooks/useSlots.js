import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { dayKey } from '../services/format.js';

// Busca horários livres (GET /agenda) e agrupa por dia: Map('2026-11-23' -> [horários])
export function useSlots(params, enabled = true) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const key = JSON.stringify(params);

  const load = useCallback(async () => {
    if (!enabled) { setSlots([]); return; }
    setLoading(true);
    setError('');
    try {
      const list = await api.agenda(params);
      setSlots(list.filter((s) => s.status === 'LIVRE' && new Date(s.inicio) > new Date()));
    } catch (e) {
      setSlots([]);
      setError(e.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  useEffect(() => { load(); }, [load]);

  const byDay = useMemo(() => {
    const m = new Map();
    [...slots].sort((a, b) => new Date(a.inicio) - new Date(b.inicio)).forEach((s) => {
      const k = dayKey(s.inicio);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(s);
    });
    return m;
  }, [slots]);

  return { slots, byDay, loading, error, reload: load };
}
