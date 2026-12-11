// Painel de acompanhamento do estudo (RF21, T-124).
// Contrato esperado do endpoint da T-123 (descrição da task no Azure):
//   GET /estudos/{id}/painel -> PainelEstudo
// Candidatos por status, participantes incluídos x limite de vagas, retirados, visitas por status
// (agendadas = pendentes, realizadas, ausentes, canceladas) e solicitações pendentes.
// Perfis: pesquisador, coordenador e administrador, todos só leitura.
// Se o contrato final no openapi.yaml mudar algum nome, ajuste só este arquivo e o painelService.ts.
import type { StatusVisitaAgendada } from '../agenda/tipos'
import type { StatusCandidato } from '../candidatos/tipos'
import type { EstadoEstudo } from '../estudos/tipos'

export interface VagasPainel {
  ocupadas: number // participantes com status INCLUIDO
  limite: number // limiteParticipantes do estudo
}

export interface PainelEstudo {
  estudo: {
    id: number
    titulo: string
    estado: EstadoEstudo
  }
  geradoEm?: string | null // ISO date-time; opcional, a tela usa a hora da consulta se não vier
  candidatosPorStatus: Record<StatusCandidato, number>
  vagas: VagasPainel
  visitasPorStatus: Record<StatusVisitaAgendada, number>
  solicitacoesPendentes: number
}

// Ordem em que os status aparecem no cartão de candidatos (mesma ordem do fluxo de recrutamento)
export const ORDEM_STATUS_CANDIDATO: StatusCandidato[] = ['CADASTRADO', 'ELEGIVEL', 'INELEGIVEL', 'INCLUIDO', 'RETIRADO']
