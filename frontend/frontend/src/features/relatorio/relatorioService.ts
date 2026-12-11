import { api } from '../../services/api'
import { ErroServidor, lerErroHttp } from '../../services/erroApi'
import type { RelatorioEstudo } from './tipos'

// Integração com o relatório do estudo (RF22). Backend: T-126, GET /estudos/{id}/relatorio.

export class ErroRelatorioApi extends ErroServidor {}

function mensagemPorStatus(status: number | null): string {
  switch (status) {
    case 403:
      return 'Seu perfil não tem permissão para ver o relatório deste estudo.'
    case 404:
      return 'Estudo não encontrado.'
    default:
      return 'Não foi possível falar com o servidor. Tente novamente.'
  }
}

export function traduzirErro(erro: unknown): ErroRelatorioApi {
  if (erro instanceof ErroRelatorioApi) return erro
  const http = lerErroHttp(erro)
  if (!http) return new ErroRelatorioApi(mensagemPorStatus(null), null, null)
  const { status, corpo } = http
  // 403 e 404 têm texto próprio da tela; nos demais vale a mensagem da API, quando houver
  const mensagem =
    status === 403 || status === 404 ? mensagemPorStatus(status) : (corpo.mensagem ?? mensagemPorStatus(status))
  return new ErroRelatorioApi(mensagem, status, corpo.codigo ?? null)
}

// Taxa de comparecimento: realizadas / (realizadas + ausentes). Agendadas e canceladas não entram na conta.
export function calcularTaxaComparecimento(realizadas: number, ausentes: number): number | null {
  const base = realizadas + ausentes
  return base === 0 ? null : realizadas / base
}

export async function buscarRelatorio(estudoId: number): Promise<RelatorioEstudo> {
  try {
    const relatorio = (await api.get<RelatorioEstudo>(`/estudos/${estudoId}/relatorio`)).data
    return {
      ...relatorio,
      // Se a API não mandar a taxa, calcula com as visitas recebidas
      taxaComparecimento:
        relatorio.taxaComparecimento ??
        calcularTaxaComparecimento(relatorio.visitas.realizadas, relatorio.visitas.ausentes),
      retiradas: relatorio.retiradas ?? [],
    }
  } catch (erro) {
    throw traduzirErro(erro)
  }
}
