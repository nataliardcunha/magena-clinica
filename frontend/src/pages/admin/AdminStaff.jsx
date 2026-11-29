import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { ConfirmModal } from '../../components/Modal.jsx';

// Cadastro de médicos, funcionárias (secretárias) e especialidades.
// A lista de funcionárias e os botões "Remover" dependem de rotas que o back AINDA NÃO tem (ver guia).
export default function AdminStaff() {
  const toast = useToast();
  const [esps, setEsps] = useState([]);
  const [staff, setStaff] = useState(null); // null = carregando, false = rota não existe
  const [tipo, setTipo] = useState('medico');
  const [f, setF] = useState({ nome: '', crm: '', especialidadeId: '', email: '', senha: '', telefone: '' });
  const [novaEsp, setNovaEsp] = useState('');
  const [toRemove, setToRemove] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const load = useCallback(async () => {
    try { setEsps(await api.especialidades()); } catch (e) { toast.error(e.message); }
    try { setStaff(await api.adminFuncionarios()); } catch { setStaff(false); }
  }, []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);
  const medicos = esps.flatMap((e) => (e.medicos ?? []).map((m) => ({ ...m, esp: e.nome })));

  async function adicionar(e) {
    e.preventDefault();
    try {
      if (tipo === 'medico') await api.adminCriarMedico({ nome: f.nome, crm: f.crm, especialidadeId: Number(f.especialidadeId) });
      else await api.adminCriarFuncionario({ nome: f.nome, email: f.email, senha: f.senha, telefone: f.telefone });
      toast.success('Cadastro concluído! Profissional adicionado com sucesso.');
      setF({ nome: '', crm: '', especialidadeId: '', email: '', senha: '', telefone: '' });
      load();
    } catch (err) { toast.error(err.message); }
  }
  async function addEsp(e) {
    e.preventDefault();
    try { await api.adminCriarEspecialidade({ nome: novaEsp.trim() }); toast.success('Especialidade criada.'); setNovaEsp(''); load(); } catch (err) { toast.error(err.message); }
  }
  async function remover() {
    try { await (toRemove.kind === 'medico' ? api.adminRemoverMedico(toRemove.item.id) : api.adminRemoverFuncionario(toRemove.item.id)); toast.success('Cadastro removido.'); load(); }
    catch (e) { toast.error(e.message); } finally { setToRemove(null); }
  }

  return (
    <div className="page">
      <h1 className="page-title">Médicos e funcionários</h1><p className="muted">Gerencie a equipe da clínica.</p>
      <div className="two-col wide-left">
        <div className="stack">
          <section className="card"><h2 className="step-title">Médicos</h2>
            {!medicos.length && <p className="muted">Nenhum médico cadastrado.</p>}
            {medicos.map((m) => <div key={m.id} className="list-row"><span><b>{m.nome}</b><small>{m.esp} · {m.crm}</small></span><button className="btn btn-danger-outline btn-sm" onClick={() => setToRemove({ kind: 'medico', item: m })}>Remover</button></div>)}
          </section>
          <section className="card"><h2 className="step-title">Funcionários (secretaria)</h2>
            {staff === false && <p className="muted">A lista de funcionárias ainda não está disponível no back-end (rota GET /admin/funcionarios). O cadastro ao lado já funciona.</p>}
            {staff && staff.map((s) => <div key={s.id} className="list-row"><span><b>{s.nome}</b><small>Secretária · {s.email}</small></span><button className="btn btn-danger-outline btn-sm" onClick={() => setToRemove({ kind: 'staff', item: s })}>Remover</button></div>)}
          </section>
        </div>
        <div className="stack">
          <form className="card" onSubmit={adicionar}>
            <h2 className="step-title">Adicionar cadastro</h2>
            <div className="field"><label htmlFor="st">Função</label><select id="st" value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="medico">Médico(a)</option><option value="secretaria">Secretário(a)</option></select></div>
            <div className="field"><label htmlFor="sn">Nome completo</label><input id="sn" required placeholder="Digite o nome" value={f.nome} onChange={set('nome')} /></div>
            {tipo === 'medico' ? <>
              <div className="field"><label htmlFor="sc">CRM</label><input id="sc" required placeholder="CRM-MG 1234" value={f.crm} onChange={set('crm')} /></div>
              <div className="field"><label htmlFor="se">Especialidade</label><select id="se" required value={f.especialidadeId} onChange={set('especialidadeId')}><option value="">Selecione</option>{esps.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select></div>
            </> : <>
              <div className="field"><label htmlFor="sm">E-mail</label><input id="sm" type="email" required placeholder="nome@clinica.com" value={f.email} onChange={set('email')} /></div>
              <div className="field"><label htmlFor="ss">Senha inicial</label><input id="ss" type="password" required minLength={6} placeholder="Mínimo 6 caracteres" value={f.senha} onChange={set('senha')} /></div>
              <div className="field"><label htmlFor="stl">Telefone</label><input id="stl" placeholder="(DD) 9 9999-9999" value={f.telefone} onChange={set('telefone')} /></div>
            </>}
            <button className="btn btn-primary btn-block">Adicionar</button>
          </form>
          <form className="card" onSubmit={addEsp}>
            <h2 className="step-title">Nova especialidade</h2>
            <div className="field"><label htmlFor="ne">Nome</label><input id="ne" required placeholder="Ex.: Ortopedia" value={novaEsp} onChange={(e) => setNovaEsp(e.target.value)} /></div>
            <button className="btn btn-outline btn-block">Criar especialidade</button>
          </form>
        </div>
      </div>
      <ConfirmModal open={!!toRemove} danger title="Remover cadastro?" text="Esta ação não pode ser desfeita." confirmLabel="Sim, remover" onClose={() => setToRemove(null)} onConfirm={remover}
        detail={toRemove && <b>{toRemove.item.nome}</b>} />
    </div>
  );
}
