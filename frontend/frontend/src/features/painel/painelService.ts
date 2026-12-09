import { isAxiosError } from 'axios'
import { api } from '../../services/api'
import type { StatusVisitaAgendada } from '../agenda/tipos'
import type { StatusCandidato } from '../candidatos/tipos'
import type { PainelEstudo } from './tipos'

// Integração com o painel de acompanhamento (RF21). Backend: T-123, GET /estudos/{id}/painel.

interface ErroApi {
  codigo?: string
  mensagem?: string
}

export class ErroPainelApi extends Error {
  readonly status: number | null
  readonly codigo: string | null

  constructor(mensagem: string, status: number | null, codigo: string | null) {
    super(mensagem)
    this.status = status
    this.codigo = codigo
  }
}

export function traduzirErro(erro: unknown): ErroPainelApi {
  if (erro instanceof ErroPainelApi) return erro
  if (!isAxiosError(erro)) {
    return new ErroPainelApi('Não foi possível falar com o servidor. Tente novamente.', null, null)
  }
  const status = erro.response?.status ?? null
  const corpo = (erro.response?.data ?? {}) as ErroApi
  const codigo = corpo.codigo ?? null
  switch (status) {
    case 403:
      return new ErroPainelApi('Seu perfil não tem permissão para ver o painel deste estudo.', status, codigo)
    case 404:
      // A API responde NAO_ENCONTRADO quando o estudo não existe. Um 404 sem esse código é a rota que não existe.
      return codigo === 'NAO_ENCONTRADO'
        ? new ErroPainelApi('Estudo não encontrado.', status, codigo)
        : new ErroPainelApi('O painel ainda não está disponível no servidor. Avise a equipe do backend.', status, codigo)
    default:
      return new ErroPainelApi(
        corpo.mensagem ?? 'Não foi possível falar com o servidor. Tente novamente.',
        status,
        codigo,
      )
  }
}

const CANDIDATOS_ZERADOS: Record<StatusCandidato, number> = {
  CADASTRADO: 0,
  ELEGIVEL: 0,
  INELEGIVEL: 0,
  INCLUIDO: 0,
  RETIRADO: 0,
}

const VISITAS_ZERADAS: Record<StatusVisitaAgendada, number> = {
  AGENDADA: 0,
  REALIZADA: 0,
  AUSENTE: 0,
  CANCELADA: 0,
}

// Um group by no banco não devolve os status sem nenhum registro: completa com zero
export function normalizarPainel(painel: PainelEstudo): PainelEstudo {
  return {
    ...painel,
    candidatosPorStatus: { ...CANDIDATOS_ZERADOS, ...(painel.candidatosPorStatus ?? {}) },
    visitasPorStatus: { ...VISITAS_ZERADAS, ...(painel.visitasPorStatus ?? {}) },
    solicitacoesPendentes: painel.solicitacoesPendentes ?? 0,
  }
}

export function totalCandidatos(painel: PainelEstudo): number {
  return Object.values(painel.candidatosPorStatus).reduce((soma, n) => soma + n, 0)
}

export function totalVisitas(painel: PainelEstudo): number {
  return Object.values(painel.visitasPorStatus).reduce((soma, n) => soma + n, 0)
}

// Sem candidato, sem visita e sem solicitação: a tela mostra o estado vazio
export function painelVazio(painel: PainelEstudo): boolean {
  return totalCandidatos(painel) === 0 && totalVisitas(painel) === 0 && painel.solicitacoesPendentes === 0
}

export async function buscarPainel(estudoId: number): Promise<PainelEstudo> {
  try {
    return normalizarPainel((await api.get<PainelEstudo>(`/estudos/${estudoId}/painel`)).data)
  } catch (erro) {
    throw traduzirErro(erro)
  }
}
