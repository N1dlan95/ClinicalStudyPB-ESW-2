// Relatório simplificado de recrutamento e acompanhamento por estudo (RF22, T-127).
// Contrato proposto para o endpoint da T-126 (descrição da task no Azure):
//   GET /estudos/{id}/relatorio -> RelatorioEstudo
// Funil de recrutamento, visitas por status (com a taxa de comparecimento) e retiradas com o motivo.
// O CSV é montado no front a partir deste JSON, então não depende do formato CSV opcional da API.
import type { EstadoEstudo } from '../estudos/tipos'

export interface FunilRecrutamento {
  cadastrados: number // todos os candidatos do estudo, em qualquer status
  elegiveis: number
  inelegiveis: number
  incluidos: number
  retirados: number
}

export interface VisitasPorStatus {
  agendadas: number
  realizadas: number
  ausentes: number
  canceladas: number
}

export interface RetiradaRelatorio {
  candidatoId: number
  nome: string
  registradaEm: string // ISO date-time
  motivo: string
}

export interface RelatorioEstudo {
  estudo: {
    id: number
    titulo: string
    estado: EstadoEstudo
    limiteParticipantes: number
  }
  geradoEm: string // ISO date-time
  recrutamento: FunilRecrutamento
  visitas: VisitasPorStatus
  // Realizadas / (realizadas + ausentes), de 0 a 1. Nulo quando ainda não há visita com comparecimento registrado.
  taxaComparecimento: number | null
  retiradas: RetiradaRelatorio[] // da mais recente para a mais antiga
}

export const ROTULO_FUNIL: Record<keyof FunilRecrutamento, string> = {
  cadastrados: 'Cadastrados',
  elegiveis: 'Elegíveis',
  inelegiveis: 'Inelegíveis',
  incluidos: 'Incluídos',
  retirados: 'Retirados',
}

export const ROTULO_VISITAS: Record<keyof VisitasPorStatus, string> = {
  agendadas: 'Agendadas',
  realizadas: 'Realizadas',
  ausentes: 'Ausentes',
  canceladas: 'Canceladas',
}
