import '../../estilos/estudos.css'
import '../../estilos/agenda.css'
import '../../estilos/relatorio.css'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AbasEstudo } from '../estudos/AbasEstudo'
import { listarEstudos } from '../estudos/estudosService'
import { ROTULO_ESTADO, type Estudo } from '../estudos/tipos'
import { dataHoraBR } from '../visitas/datas'
import { baixarCsv, formatarPercentual, gerarCsvRelatorio, nomeArquivoCsv } from './csv'
import { buscarRelatorio, traduzirErro } from './relatorioService'
import {
  ROTULO_FUNIL,
  ROTULO_VISITAS,
  type FunilRecrutamento,
  type RelatorioEstudo,
  type VisitasPorStatus,
} from './tipos'

// Relatório simplificado de recrutamento e acompanhamento por estudo (RF22, T-127).
// Pesquisador e coordenador escolhem o estudo, veem as seções e podem imprimir ou baixar em CSV.
export function RelatorioEstudoPage() {
  const { id } = useParams<{ id: string }>()
  const estudoId = Number(id)
  const navegar = useNavigate()

  const [estudos, setEstudos] = useState<Estudo[]>([])
  const [relatorio, setRelatorio] = useState<RelatorioEstudo | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [tentativa, setTentativa] = useState(0)

  // Lista para a seleção do estudo. Se falhar, a tela continua com o relatório do estudo da rota.
  useEffect(() => {
    let ativo = true
    listarEstudos()
      .then((lista) => {
        if (ativo) setEstudos(lista)
      })
      .catch(() => {
        if (ativo) setEstudos([])
      })
    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    let ativo = true
    setCarregando(true)
    setErro('')
    buscarRelatorio(estudoId)
      .then((dados) => {
        if (ativo) setRelatorio(dados)
      })
      .catch((e) => {
        if (!ativo) return
        setRelatorio(null)
        setErro(`Não foi possível carregar o relatório. ${traduzirErro(e).message}`)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => {
      ativo = false
    }
  }, [estudoId, tentativa])

  const titulo = relatorio?.estudo.titulo ?? estudos.find((e) => e.id === estudoId)?.titulo ?? 'Estudo'
  const semDados = relatorio !== null && relatorio.recrutamento.cadastrados === 0

  function baixar() {
    if (!relatorio) return
    baixarCsv(gerarCsvRelatorio(relatorio), nomeArquivoCsv(estudoId))
  }

  return (
    <div className="pagina relatorio">
      <nav className="migalhas nao-imprimir">
        <Link to="/estudos">Estudos</Link> / {titulo} / Relatório
      </nav>

      <div className="nao-imprimir">
        <AbasEstudo estudoId={estudoId} ativa="relatorio" />
      </div>

      <div className="pagina__cabecalho">
        <div>
          <div className="titulo-com-selo">
            <h1>Relatório do estudo</h1>
            {relatorio && (
              <span className={`selo selo--${relatorio.estudo.estado.toLowerCase()}`}>
                {ROTULO_ESTADO[relatorio.estudo.estado]}
              </span>
            )}
          </div>
          <p className="pagina__subtitulo">
            {relatorio
              ? `${relatorio.estudo.titulo} · gerado em ${dataHoraBR(relatorio.geradoEm)}`
              : 'Recrutamento e acompanhamento dos participantes do estudo.'}
          </p>
        </div>

        <div className="relatorio__acoes nao-imprimir">
          <button
            type="button"
            className="botao botao--contorno"
            onClick={() => window.print()}
            disabled={!relatorio}
          >
            Imprimir
          </button>
          <button type="button" className="botao botao--primario" onClick={baixar} disabled={!relatorio}>
            Baixar CSV
          </button>
        </div>
      </div>

      {estudos.length > 1 && (
        <section className="cartao relatorio__selecao nao-imprimir" aria-label="Seleção do estudo">
          <label htmlFor="relatorio-estudo">Estudo</label>
          <select
            id="relatorio-estudo"
            className="pn-campo__entrada"
            value={estudoId}
            onChange={(e) => navegar(`/estudos/${e.target.value}/relatorio`)}
          >
            {estudos.map((e) => (
              <option key={e.id} value={e.id}>
                {e.titulo}
              </option>
            ))}
          </select>
        </section>
      )}

      {erro && (
        <div className="aviso aviso--erro relatorio__erro" role="alert">
          <span>{erro}</span>
          <button
            type="button"
            className="botao botao--contorno botao--pequeno"
            onClick={() => setTentativa((t) => t + 1)}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {carregando && (
        <section className="cartao agenda-estado" role="status" aria-live="polite">
          <div className="agenda-estado__icone" aria-hidden="true">
            ⌛
          </div>
          <h2>Carregando relatório…</h2>
          <p>Reunindo os dados de recrutamento, visitas e retiradas do estudo.</p>
        </section>
      )}

      {!carregando && semDados && (
        <section className="cartao agenda-estado" role="status">
          <div className="agenda-estado__icone" aria-hidden="true">
            📊
          </div>
          <h2>Ainda não há dados para o relatório</h2>
          <p>
            Este estudo ainda não tem candidatos cadastrados. O relatório é preenchido conforme o recrutamento e as
            visitas acontecem.
          </p>
        </section>
      )}

      {!carregando && relatorio && !semDados && <SecoesRelatorio relatorio={relatorio} />}

      <footer className="pagina__rodape nao-imprimir">
        <Link to="/estudos" className="botao botao--contorno">
          Voltar aos estudos
        </Link>
      </footer>
    </div>
  )
}

function SecoesRelatorio({ relatorio }: { relatorio: RelatorioEstudo }) {
  const { recrutamento, visitas, retiradas, estudo } = relatorio
  const totalVisitas = visitas.agendadas + visitas.realizadas + visitas.ausentes + visitas.canceladas
  const ocupacao = `${recrutamento.incluidos} de ${estudo.limiteParticipantes} ${
    estudo.limiteParticipantes === 1 ? 'vaga' : 'vagas'
  }`

  return (
    <>
      <section className="relatorio__secao" aria-labelledby="relatorio-recrutamento">
        <h2 id="relatorio-recrutamento">Recrutamento</h2>
        <div className="agenda-indicadores">
          {(Object.keys(ROTULO_FUNIL) as (keyof FunilRecrutamento)[]).map((chave) => (
            <div key={chave} className="cartao agenda-indicador">
              <small>{ROTULO_FUNIL[chave]}</small>
              <strong>{recrutamento[chave]}</strong>
              {chave === 'incluidos' && <span className="agenda-indicador__detalhe">{ocupacao}</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="relatorio__secao" aria-labelledby="relatorio-visitas">
        <h2 id="relatorio-visitas">Visitas</h2>
        <div className="agenda-indicadores">
          {(Object.keys(ROTULO_VISITAS) as (keyof VisitasPorStatus)[]).map((chave) => (
            <div key={chave} className="cartao agenda-indicador">
              <small>{ROTULO_VISITAS[chave]}</small>
              <strong>{visitas[chave]}</strong>
            </div>
          ))}
          <div className="cartao agenda-indicador">
            <small>Taxa de comparecimento</small>
            <strong>{formatarPercentual(relatorio.taxaComparecimento)}</strong>
            <span className="agenda-indicador__detalhe">
              {relatorio.taxaComparecimento === null ? 'Sem visitas concluídas' : 'Realizadas ÷ (realizadas + ausentes)'}
            </span>
          </div>
        </div>
        <p className="contagem">
          {totalVisitas} {totalVisitas === 1 ? 'visita registrada' : 'visitas registradas'} no estudo
        </p>
      </section>

      <section className="relatorio__secao" aria-labelledby="relatorio-retiradas">
        <h2 id="relatorio-retiradas">Retiradas</h2>
        {retiradas.length === 0 ? (
          <p className="pn-campo__dica">Nenhum participante foi retirado deste estudo.</p>
        ) : (
          <div className="cartao cartao--tabela">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Participante</th>
                  <th>Data</th>
                  <th>Motivo</th>
                </tr>
              </thead>
              <tbody>
                {retiradas.map((r) => (
                  <tr key={r.candidatoId}>
                    <td>
                      <strong>{r.nome}</strong>
                    </td>
                    <td>{dataHoraBR(r.registradaEm)}</td>
                    <td>{r.motivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
