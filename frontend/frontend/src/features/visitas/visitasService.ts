import { isAxiosError } from 'axios'
import { api } from '../../services/api'

export type StatusVisita = 'AGENDADA' | 'REALIZADA' | 'AUSENTE' | 'CANCELADA'
export type StatusSolicitacaoReagendamento = 'PENDENTE' | 'APROVADA' | 'RECUSADA'

export interface SolicitacaoReagendamentoResumo {
  id: number
  justificativa: string | null
  status: StatusSolicitacaoReagendamento
  criadoEm: string
}

export interface VisitaCoordenador {
  id: number
  estudoId: number
  participanteId: number
  participanteNome: string
  participanteEmail: string
  visitaPrevistaId: number
  visitaPrevistaNome: string
  dataHora: string // ISO: aaaa-mm-ddThh:mm:ss
  local: string | null
  status: StatusVisita
  presencaConfirmada: boolean
  presencaConfirmadaEm: string | null
  reagendamentoPendente: SolicitacaoReagendamentoResumo | null
}

export interface DecisaoReagendamentoEntrada {
  decisao: 'APROVADA' | 'RECUSADA'
  novaDataHora?: string | null
}

function extrairMensagem(erro: unknown): string {
  if (isAxiosError(erro)) {
    const corpo = erro.response?.data as { mensagem?: string } | undefined
    if (corpo?.mensagem) return corpo.mensagem
    if (erro.response?.status === 403) return 'Seu perfil não tem permissão para esta ação.'
    if (erro.response?.status === 404) return 'Estudo ou solicitação não encontrada.'
  }
  return 'Não foi possível falar com o servidor. Tente novamente.'
}

export async function listarVisitasDoEstudo(estudoId: number): Promise<VisitaCoordenador[]> {
  try {
    return (await api.get<VisitaCoordenador[]>(`/estudos/${estudoId}/visitas`)).data
  } catch (erro) {
    throw new Error(extrairMensagem(erro))
  }
}

export async function decidirReagendamento(
  solicitacaoId: number,
  dados: DecisaoReagendamentoEntrada,
): Promise<VisitaCoordenador> {
  try {
    return (
      await api.patch<VisitaCoordenador>(`/solicitacoes-reagendamento/${solicitacaoId}`, dados)
    ).data
  } catch (erro) {
    throw new Error(extrairMensagem(erro))
  }
}
