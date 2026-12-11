import '../../estilos/estudos.css'
import '../../estilos/candidatos.css'
import '../../estilos/agenda.css'
import '../../estilos/acompanhamento.css'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ROTULO_STATUS_VISITA } from '../agenda/tipos'
import { useAutorizacao } from '../auth/useAutorizacao'
import { ROTULO_STATUS_CANDIDATO } from '../candidatos/tipos'
import { AbasEstudo } from '../estudos/AbasEstudo'
import { ROTULO_ESTADO } from '../estudos/tipos'
import { dataHoraBR } from '../visitas/datas'
import { buscarPainel, painelVazio, totalCandidatos } from './painelService'
import { ORDEM_STATUS_CANDIDATO, type PainelEstudo } from './tipos'

// T-124: painel de acompanhamento do estudo (RF21). Pesquisador, coordenador e administrador consultam;
// os atalhos para candidatos, agenda e solicitações só aparecem para quem pode abrir essas telas.

// Hora local no formato aaaa-mm-ddThh:mm (o toISOString daria a hora em UTC)
function agoraLocal(): string {
  const d = new Date()
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}T${dois(d.getHours())}:${dois(d.getMinutes())}`
}

function plural(n: number, singular: string, pluralTexto: string) {
  return `${n} ${n === 1 ? singular : pluralTexto}`
}

function CartaoCandidatos({ painel, linkCandidatos }: { painel: PainelEstudo; linkCandidatos: string | null }) {
  const total = totalCandidatos(painel)
  return (
    <section className="cartao indicador-painel" aria-labelledby="painel-candidatos">
      <h2 className="indicador-painel__titulo" id="painel-candidatos">
        Candidatos por status
      </h2>
      <p className="indicador-painel__valor" data-testid="total-candidatos">
        {total} <small>{total === 1 ? 'candidato' : 'candidatos'}</small>
      </p>
      <ul className="indicador-painel__lista">
        {ORDEM_STATUS_CANDIDATO.map((status) => (
          <li key={status}>
            <span className={`selo selo--candidato-${status.toLowerCase()}`}>{ROTULO_STATUS_CANDIDATO[status]}</span>
            <strong aria-label={`${ROTULO_STATUS_CANDIDATO[status]}: ${painel.candidatosPorStatus[status]}`}>
              {painel.candidatosPorStatus[status]}
            </strong>
          </li>
        ))}
      </ul>
      {linkCandidatos && (
        <div className="indicador-painel__rodape">
          <Link to={linkCandidatos} className="link">
            Ver candidatos
          </Link>
        </div>
      )}
    </section>
  )
}

function CartaoVagas({ painel }: { painel: PainelEstudo }) {
  const { ocupadas, limite } = painel.vagas
  const livres = Math.max(limite - ocupadas, 0)
  const percentual = limite > 0 ? Math.min(Math.round((ocupadas / limite) * 100), 100) : 0
  const cheia = limite > 0 && ocupadas >= limite
  return (
    <section className="cartao indicador-painel" aria-labelledby="painel-vagas">
      <h2 className="indicador-painel__titulo" id="painel-vagas">
        Vagas ocupadas
      </h2>
      <p className="indicador-painel__valor" data-testid="vagas">
        {ocupadas} <small>de {plural(limite, 'vaga', 'vagas')}</small>
      </p>
      <div
        className="barra-vagas"
        role="progressbar"
        aria-label="Vagas ocupadas"
        aria-valuemin={0}
        aria-valuemax={limite}
        aria-valuenow={Math.min(ocupadas, limite)}
      >
        <div
          className={cheia ? 'barra-vagas__preenchido barra-vagas__preenchido--cheia' : 'barra-vagas__preenchido'}
          style={{ width: `${percentual}%` }}
        />
      </div>
      <p className="indicador-painel__detalhe">
        {cheia ? 'Vagas esgotadas: novas inclusões ficam bloqueadas.' : `${plural(livres, 'vaga livre', 'vagas livres')} (${percentual}% ocupado).`}
      </p>
      <p className="indicador-painel__detalhe">
        {plural(painel.candidatosPorStatus.RETIRADO, 'participante retirado', 'participantes retirados')}
      </p>
    </section>
  )
}

function CartaoVisitas({ painel, linkAgenda }: { painel: PainelEstudo; linkAgenda: string }) {
  const v = painel.visitasPorStatus
  return (
    <section className="cartao indicador-painel" aria-labelledby="painel-visitas">
      <h2 className="indicador-painel__titulo" id="painel-visitas">
        Visitas realizadas x pendentes
      </h2>
      <p className="indicador-painel__valor" data-testid="visitas">
        {v.REALIZADA} <small>realizadas · {v.AGENDADA} pendentes</small>
      </p>
      <ul className="indicador-painel__lista">
        {(['AGENDADA', 'REALIZADA', 'AUSENTE', 'CANCELADA'] as const).map((status) => (
          <li key={status}>
            <span className={`selo selo--visita-${status.toLowerCase()}`}>{ROTULO_STATUS_VISITA[status]}</span>
            <strong aria-label={`${ROTULO_STATUS_VISITA[status]}: ${v[status]}`}>{v[status]}</strong>
          </li>
        ))}
      </ul>
      <div className="indicador-painel__rodape">
        <Link to={linkAgenda} className="link">
          Ver agenda
        </Link>
      </div>
    </section>
  )
}

function CartaoSolicitacoes({ painel, linkSolicitacoes }: { painel: PainelEstudo; linkSolicitacoes: string | null }) {
  const n = painel.solicitacoesPendentes
  return (
    <section
      className={n > 0 ? 'cartao indicador-painel indicador-painel--destaque' : 'cartao indicador-painel'}
      aria-labelledby="painel-solicitacoes"
    >
      <h2 className="indicador-painel__titulo" id="painel-solicitacoes">
        Solicitações pendentes
      </h2>
      <p className="indicador-painel__valor" data-testid="solicitacoes">
        {n} <small>{n === 1 ? 'pendente' : 'pendentes'}</small>
      </p>
      <p className="indicador-painel__detalhe">
        {n > 0
          ? 'Pedidos de reagendamento ou de retirada enviados pelo aplicativo aguardando decisão do coordenador.'
          : 'Nenhum pedido de reagendamento ou de retirada aguardando decisão.'}
      </p>
      {linkSolicitacoes && n > 0 && (
        <div className="indicador-painel__rodape">
          <Link to={linkSolicitacoes} className="link">
            Decidir solicitações
          </Link>
        </div>
      )}
    </section>
  )
}

export function PainelEstudoPage() {
  const { id } = useParams<{ id: string }>()
  const idEstudo = Number(id)
  const { pode } = useAutorizacao()

  const [painel, setPainel] = useState<PainelEstudo | null>(null)
  const [consultadoEm, setConsultadoEm] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    let ativo = true
    setCarregando(true)
    setErro('')
    buscarPainel(idEstudo)
      .then((dados) => {
        if (!ativo) return
        setPainel(dados)
        setConsultadoEm(dados.geradoEm ?? agoraLocal())
      })
      .catch((e: Error) => {
        if (!ativo) return
        setPainel(null)
        setErro(e.message)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => {
      ativo = false
    }
  }, [idEstudo, tentativa])

  const base = `/estudos/${idEstudo}`
  const atualizar = () => setTentativa((n) => n + 1)

  return (
    <div className="pagina">
      <nav className="migalhas">
        <Link to="/estudos">Estudos</Link> / {painel?.estudo.titulo ?? 'Estudo'} / Painel
      </nav>

      <AbasEstudo estudoId={idEstudo} ativa="painel" />

      <div className="pagina__cabecalho">
        <div>
          <div className="titulo-com-selo">
            <h1>Painel de acompanhamento</h1>
            {painel && (
              <span className={`selo selo--${painel.estudo.estado.toLowerCase()}`}>
                {ROTULO_ESTADO[painel.estudo.estado]}
              </span>
            )}
          </div>
          <p className="pagina__subtitulo">
            Candidatos, vagas, visitas e solicitações do estudo{painel ? ` ${painel.estudo.titulo}` : ''}.
          </p>
        </div>
        <button type="button" className="botao botao--contorno" onClick={atualizar} disabled={carregando}>
          Atualizar
        </button>
      </div>

      {carregando && (
        <section className="cartao agenda-estado" role="status" aria-live="polite">
          <div className="agenda-estado__icone" aria-hidden="true">
            ⌛
          </div>
          <h2>Carregando painel…</h2>
          <p>Buscando os números de candidatos, vagas, visitas e solicitações do estudo.</p>
          <div className="agenda-skeleton" aria-hidden="true">
            <div className="agenda-skeleton__linha" />
            <div className="agenda-skeleton__linha" />
          </div>
        </section>
      )}

      {!carregando && erro && (
        <section className="cartao agenda-estado" role="alert">
          <div className="agenda-estado__icone" aria-hidden="true">
            !
          </div>
          <h2>Não foi possível carregar o painel</h2>
          <p>{erro}</p>
          <div className="agenda-estado__acoes">
            <button type="button" className="botao botao--contorno" onClick={atualizar}>
              Tentar de novo
            </button>
          </div>
        </section>
      )}

      {!carregando && !erro && painel && (
        <>
          {consultadoEm && <p className="acompanhamento__atualizado">Atualizado em {dataHoraBR(consultadoEm)}</p>}

          {painelVazio(painel) ? (
            <section className="cartao agenda-estado" role="status">
              <div className="agenda-estado__icone" aria-hidden="true">
                ∅
              </div>
              <h2>Nenhum dado de acompanhamento ainda</h2>
              <p>
                Este estudo ainda não tem candidatos, visitas ou solicitações. Os números aparecem aqui assim que o
                recrutamento começar.
              </p>
              {pode('gerenciarCandidatos') && (
                <div className="agenda-estado__acoes">
                  <Link to={`${base}/candidatos`} className="botao botao--contorno">
                    Ver candidatos
                  </Link>
                </div>
              )}
            </section>
          ) : (
            <div className="acompanhamento__grade">
              <CartaoCandidatos
                painel={painel}
                linkCandidatos={pode('gerenciarCandidatos') ? `${base}/candidatos` : null}
              />
              <CartaoVagas painel={painel} />
              <CartaoVisitas painel={painel} linkAgenda={`${base}/agenda`} />
              <CartaoSolicitacoes
                painel={painel}
                linkSolicitacoes={pode('decidirSolicitacoes') ? `${base}/solicitacoes` : null}
              />
            </div>
          )}
        </>
      )}

      <footer className="pagina__rodape">
        <Link to="/estudos" className="botao botao--contorno">
          Voltar aos estudos
        </Link>
      </footer>
    </div>
  )
}
