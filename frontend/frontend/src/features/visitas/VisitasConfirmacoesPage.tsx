import '../../estilos/estudos.css'
import '../../estilos/candidatos.css'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { isoParaBR } from '../estudos/datas'
import { buscarEstudo } from '../estudos/estudosService'
import { ROTULO_ESTADO, type Estudo } from '../estudos/tipos'
import {
  decidirReagendamento,
  listarVisitasDoEstudo,
  type VisitaCoordenador,
} from './visitasService'

type FiltroPresenca = 'TODAS' | 'REAGENDAMENTO' | 'CONFIRMADA' | 'AGUARDANDO'

const ROTULO_FILTRO: Record<FiltroPresenca, string> = {
  TODAS: 'Todas',
  REAGENDAMENTO: 'Reagendamento solicitado',
  CONFIRMADA: 'Presença confirmada',
  AGUARDANDO: 'Aguardando confirmação',
}

function formatarDataHoraBR(iso: string): string {
  if (!iso) return '—'
  const [data, hora] = iso.split('T')
  const horaCurta = hora ? hora.slice(0, 5) : ''
  return horaCurta ? `${isoParaBR(data)} às ${horaCurta}` : isoParaBR(data)
}

export function VisitasConfirmacoesPage() {
  const { estudoId } = useParams<{ estudoId: string }>()
  const idEstudo = Number(estudoId)

  const [estudo, setEstudo] = useState<Estudo | null>(null)
  const [visitas, setVisitas] = useState<VisitaCoordenador[]>([])
  const [filtro, setFiltro] = useState<FiltroPresenca>('TODAS')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const [remarcando, setRemarcando] = useState<VisitaCoordenador | null>(null)
  const [novaData, setNovaData] = useState('')
  const [novaHora, setNovaHora] = useState('09:00')
  const [erroModal, setErroModal] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    let ativo = true
    Promise.all([buscarEstudo(idEstudo), listarVisitasDoEstudo(idEstudo)])
      .then(([e, lista]) => {
        if (!ativo) return
        setEstudo(e)
        setVisitas(lista)
        setErro('')
      })
      .catch((e: Error) => {
        if (ativo) setErro(`Não foi possível carregar as visitas do estudo. ${e.message}`)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => {
      ativo = false
    }
  }, [idEstudo])

  const filtradas = useMemo(() => {
    return visitas.filter((v) => {
      if (filtro === 'REAGENDAMENTO') return v.reagendamentoPendente !== null
      if (filtro === 'CONFIRMADA') return v.presencaConfirmada
      if (filtro === 'AGUARDANDO') return !v.presencaConfirmada && v.reagendamentoPendente === null
      return true
    })
  }, [visitas, filtro])

  const totalConfirmadas = visitas.filter((v) => v.presencaConfirmada).length
  const totalReagendamentos = visitas.filter((v) => v.reagendamentoPendente !== null).length

  function abrirModalRemarcar(visita: VisitaCoordenador) {
    const [dataAtual, horaAtual] = visita.dataHora.split('T')
    setRemarcando(visita)
    setNovaData(dataAtual ?? '')
    setNovaHora(horaAtual ? horaAtual.slice(0, 5) : '09:00')
    setErroModal('')
  }

  async function confirmarRemarcacao(evento: FormEvent) {
    evento.preventDefault()
    if (!remarcando?.reagendamentoPendente) return
    if (!novaData.trim() || !novaHora.trim()) {
      setErroModal('Informe a nova data e o novo horário para aprovar o reagendamento.')
      return
    }
    setSalvando(true)
    setErroModal('')
    setErro('')
    setSucesso('')
    try {
      const atualizada = await decidirReagendamento(remarcando.reagendamentoPendente.id, {
        decisao: 'APROVADA',
        novaDataHora: `${novaData}T${novaHora}:00`,
      })
      setVisitas((atuais) => atuais.map((v) => (v.id === atualizada.id ? atualizada : v)))
      setSucesso(
        `Reagendamento de ${remarcando.participanteNome} aprovado para ${formatarDataHoraBR(atualizada.dataHora)}.`,
      )
      setRemarcando(null)
    } catch (e) {
      setErroModal(e instanceof Error ? e.message : 'Não foi possível aprovar o reagendamento.')
    } finally {
      setSalvando(false)
    }
  }

  async function recusarSolicitacao(visita: VisitaCoordenador) {
    if (!visita.reagendamentoPendente) return
    setSalvando(true)
    setErro('')
    setSucesso('')
    try {
      const atualizada = await decidirReagendamento(visita.reagendamentoPendente.id, {
        decisao: 'RECUSADA',
      })
      setVisitas((atuais) => atuais.map((v) => (v.id === atualizada.id ? atualizada : v)))
      setSucesso(`Solicitação de reagendamento de ${visita.participanteNome} recusada.`)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível recusar a solicitação.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="pagina">
      <nav className="migalhas">
        <Link to="/estudos">Estudos</Link> / {estudo?.titulo ?? 'Estudo'} / Confirmações e reagendamentos
      </nav>

      <div className="pagina__cabecalho">
        <div>
          <div className="titulo-com-selo">
            <h1>Visitas: confirmações e reagendamentos</h1>
            {estudo && (
              <span className={`selo selo--${estudo.estado.toLowerCase()}`}>
                {ROTULO_ESTADO[estudo.estado]}
              </span>
            )}
          </div>
          <p className="pagina__subtitulo">
            Acompanhe as confirmações de presença e responda às solicitações de reagendamento enviadas pelos
            participantes no aplicativo mobile.
          </p>
        </div>
        <Link to={`/estudos/${idEstudo}/candidatos`} className="botao botao--contorno">
          Ver candidatos
        </Link>
      </div>

      <div className="indicadores">
        <div className="cartao indicador">
          <small>Visitas agendadas</small>
          <strong>{visitas.length}</strong>
        </div>
        <div className="cartao indicador">
          <small>Presenças confirmadas</small>
          <strong>{totalConfirmadas}</strong>
        </div>
        <div className="cartao indicador">
          <small>Reagendamentos pendentes</small>
          <strong>{totalReagendamentos}</strong>
        </div>
      </div>

      <div className="filtros">
        <div className="chips" role="group" aria-label="Filtrar visitas por resposta do participante">
          {(Object.keys(ROTULO_FILTRO) as FiltroPresenca[]).map((chave) => (
            <button
              key={chave}
              type="button"
              className={filtro === chave ? 'chip chip--ativo' : 'chip'}
              aria-pressed={filtro === chave}
              onClick={() => setFiltro(chave)}
            >
              {ROTULO_FILTRO[chave]}
            </button>
          ))}
        </div>
      </div>

      {erro && (
        <div className="aviso aviso--erro" role="alert">
          {erro}
        </div>
      )}
      {sucesso && (
        <div className="aviso aviso--sucesso" role="status">
          {sucesso}
        </div>
      )}

      <div className="cartao cartao--tabela">
        <table className="tabela">
          <thead>
            <tr>
              <th>Participante</th>
              <th>Visita</th>
              <th>Data e hora</th>
              <th>Confirmação</th>
              <th>Reagendamento</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {!carregando &&
              filtradas.map((v) => (
                <tr key={v.id}>
                  <td>
                    <strong>{v.participanteNome}</strong>
                    <small>{v.participanteEmail}</small>
                  </td>
                  <td>
                    <strong>{v.visitaPrevistaNome}</strong>
                    {v.local && <small>{v.local}</small>}
                  </td>
                  <td>{formatarDataHoraBR(v.dataHora)}</td>
                  <td>
                    {v.presencaConfirmada ? (
                      <span className="selo selo--candidato-incluido">Presença confirmada</span>
                    ) : (
                      <span className="selo selo--candidato-cadastrado">Aguardando</span>
                    )}
                  </td>
                  <td>
                    {v.reagendamentoPendente ? (
                      <div>
                        <span className="selo selo--planejamento">Reagendamento solicitado</span>
                        <small>
                          {v.reagendamentoPendente.justificativa
                            ? `Justificativa: ${v.reagendamentoPendente.justificativa}`
                            : 'Sem justificativa informada.'}
                        </small>
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="tabela__acao">
                    {v.reagendamentoPendente && (
                      <span className="tabela__acoes">
                        <button
                          type="button"
                          className="botao botao--primario botao--pequeno"
                          disabled={salvando}
                          onClick={() => abrirModalRemarcar(v)}
                        >
                          Remarcar
                        </button>
                        <button
                          type="button"
                          className="botao botao--perigo botao--pequeno"
                          disabled={salvando}
                          onClick={() => recusarSolicitacao(v)}
                        >
                          Recusar
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            {!carregando && filtradas.length === 0 && (
              <tr>
                <td colSpan={6} className="tabela__vazia">
                  Nenhuma visita encontrada para este filtro.
                </td>
              </tr>
            )}
            {carregando && (
              <tr>
                <td colSpan={6} className="tabela__vazia">
                  Carregando visitas do estudo…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {remarcando && (
        <div className="dialogo__fundo">
          <form
            className="cartao dialogo"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-remarcar"
            onSubmit={confirmarRemarcacao}
          >
            <h2 id="titulo-remarcar">Aprovar reagendamento</h2>
            <p className="cartao__texto">
              Defina a nova data e horário para <strong>{remarcando.participanteNome}</strong> (
              {remarcando.visitaPrevistaNome}).
            </p>
            {remarcando.reagendamentoPendente?.justificativa && (
              <p className="cartao__texto" style={{ marginTop: '6px' }}>
                <strong>Justificativa do participante:</strong>{' '}
                {remarcando.reagendamentoPendente.justificativa}
              </p>
            )}
            {erroModal && (
              <div className="aviso aviso--erro" role="alert" style={{ marginTop: '10px' }}>
                {erroModal}
              </div>
            )}
            <div className="formulario__grade" style={{ marginTop: '12px' }}>
              <label className="pn-campo">
                <span className="pn-campo__rotulo">Nova data *</span>
                <input
                  type="date"
                  className="pn-campo__entrada"
                  value={novaData}
                  onChange={(e) => setNovaData(e.target.value)}
                />
              </label>
              <label className="pn-campo">
                <span className="pn-campo__rotulo">Novo horário *</span>
                <input
                  type="time"
                  className="pn-campo__entrada"
                  value={novaHora}
                  onChange={(e) => setNovaHora(e.target.value)}
                />
              </label>
            </div>
            <div className="dialogo__acoes">
              <button
                type="button"
                className="botao botao--contorno"
                disabled={salvando}
                onClick={() => setRemarcando(null)}
              >
                Cancelar
              </button>
              <button type="submit" className="botao botao--primario" disabled={salvando}>
                {salvando ? 'Salvando…' : 'Confirmar nova data'}
              </button>
            </div>
          </form>
        </div>
      )}

      <footer className="pagina__rodape">
        <Link to="/estudos" className="botao botao--contorno">
          Voltar aos estudos
        </Link>
      </footer>
    </div>
  )
}
