
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CLINIC } from '../config/clinic.js';
import { IMAGES } from '../config/images.js';
import { normalize } from '../services/format.js';
import Icon from '../components/Icon.jsx';

const ESP_INFO = {
  cardiologia: ['heart', 'Cuidado completo com a saúde do seu coração.'],
  dermatologia: ['sparkle', 'Cuidados com a pele, os cabelos e as unhas.'],
  pediatria: ['smile', 'Acompanhamento do crescimento e do desenvolvimento.'],
  'clinica geral': ['stethoscope', 'Prevenção, diagnóstico e acompanhamento da sua saúde.'],
};

const info = (nome) =>
  ESP_INFO[normalize(nome)] ?? [
    'stethoscope',
    'Atendimento com profissionais qualificados.',
  ];

const SERVICES = [
  ['calendar', 'Agendamento online 24 horas'],
  ['clock', 'Consultas de 50 minutos'],
  ['check', 'Remarcação simples'],
  ['phone', 'Atendimento de segunda a sexta'],
];

const STEPS = [
  ['Crie sua conta', 'Cadastre-se em menos de 1 minuto.'],
  ['Escolha', 'Especialidade, dia e horário.'],
  ['Confirme', 'Revise e finalize o agendamento.'],
  ['Seja atendido', 'No dia e horário marcados.'],
];

export default function Home() {
  const { user, isAdmin } = useAuth();

  const [esps, setEsps] = useState([]);
  const [erro, setErro] = useState('');

  useEffect(() => {
    api
      .especialidades()
      .then(setEsps)
      .catch((e) => setErro(e.message));
  }, []);

  const medicos = esps.flatMap((e) =>
    (e.medicos ?? []).map((m) => ({
      ...m,
      esp: e.nome,
    }))
  );

  return (
    <div className="page">
      <section className="hero">
        <div>
          <span className="chip">
            {user
              ? `Olá, ${user.nome.split(' ')[0]}!`
              : 'Sua saúde em boas mãos'}
          </span>

          <h1>Cuidado completo para o seu bem-estar.</h1>

          <p className="lead">
            Consultas, acompanhamento e um time de especialistas prontos
            para cuidar de você.
          </p>

          <div className="row">
            {isAdmin ? (
              <Link className="btn btn-primary" to="/admin/consultas">
                Gerenciar consultas
              </Link>
            ) : (
              <>
                <Link className="btn btn-primary" to="/agendar">
                  Agendar consulta
                </Link>

                {user ? (
                  <Link className="btn btn-outline" to="/minhas-consultas">
                    Minhas consultas
                  </Link>
                ) : (
                  <Link className="btn btn-outline" to="/#especialidades">
                    Conhecer especialidades
                  </Link>
                )}
              </>
            )}
          </div>
        </div>

        <img
          className="hero-img"
          src={IMAGES.hero}
          alt="Médica sorrindo com estetoscópio"
        />
      </section>

      <section className="services card">
        <div>
          <small className="eyebrow">Nossos serviços</small>
          <h2>Tudo o que você precisa em um só lugar.</h2>
        </div>

        {SERVICES.map(([ic, t]) => (
          <div key={t} className="service">
            <span className="round">
              <Icon name={ic} />
            </span>
            <b>{t}</b>
          </div>
        ))}
      </section>

      <section id="especialidades" className="block">
        <h2 className="block-title">Nossas especialidades</h2>

        <p className="muted">
          Conte com profissionais qualificados em cada área.
        </p>

        {erro && <p className="error-text">{erro}</p>}

        <div className="grid-3">
          {esps.map((e) => {
            const [ic, desc] = info(e.nome);

            return (
              <article key={e.id} className="card esp-card">
                <span className="round">
                  <Icon name={ic} />
                </span>

                <h3>{e.nome}</h3>

                <p className="muted">{desc}</p>

                <Link
                  className="btn btn-primary btn-sm"
                  to={`/agendar?esp=${e.id}`}
                >
                  Ver horários
                </Link>
              </article>
            );
          })}

          {!esps.length && !erro && (
            <p className="muted">
              Carregando especialidades... (o primeiro acesso pode levar
              cerca de 1 minuto)
            </p>
          )}
        </div>
      </section>

      <section className="how card">
        <span className="round big">
          <Icon name="calendar" size={30} />
        </span>

        <div>
          <small className="eyebrow">Como funciona</small>
          <h2>Agende sua consulta em poucos cliques</h2>
        </div>

        {STEPS.map(([t, d], i) => (
          <div key={t} className="step">
            <span className="num">{i + 1}</span>
            <b>{t}</b>
            <small>{d}</small>
          </div>
        ))}
      </section>

      <section id="equipe" className="block">
        <h2 className="block-title">Conheça nossa equipe</h2>

        <p className="muted">
          Profissionais experientes e comprometidos com o seu cuidado.
        </p>

        <div className="grid-3">
          {medicos.map((m) => {
            const especialidade = normalize(m.esp);

            const foto =
              IMAGES.doctors[especialidade] || IMAGES.hero;

            return (
              <article key={m.id} className="card team-card">
                <img
                  src={foto}
                  alt={`Foto de ${m.nome}`}
                />

                <h3>{m.nome}</h3>

                <p className="muted">{m.esp}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section id="contato" className="card contact">
        <div>
          <h2>Estamos aqui para te atender</h2>
          <p className="muted">
            Fale com a clínica ou venha nos visitar.
          </p>
        </div>

        <p>
          <Icon name="phone" /> {CLINIC.phone}
        </p>

        <p>
          <Icon name="pin" /> {CLINIC.address}
        </p>

        <p>
          <Icon name="clock" /> {CLINIC.hours}
        </p>
      </section>
    </div>
  );
}
