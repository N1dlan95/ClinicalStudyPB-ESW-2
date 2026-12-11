import type { TipoStatus } from '../../components/StatusChip';
import type { Participacao, StatusEstudo, StatusSolicitacao, StatusVisita } from './types';

export function formatarData(iso: string): string {
  const [ano, mes, dia] = iso.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

/** "25/12/2026" vira "2026-12-25"; null quando não é uma data que existe. */
export function dataDigitadaParaIso(texto: string): string | null {
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto.trim());
  if (!partes) return null;
  const [, dia, mes, ano] = partes;
  const data = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
  const iso = `${ano}-${mes}-${dia}`;
  return data.toISOString().slice(0, 10) === iso ? iso : null;
}

export function formatarDataHora(iso: string): string {
  return `${formatarData(iso)} · ${iso.slice(11, 16)}`;
}

export const rotuloStatusEstudo: Record<StatusEstudo, { texto: string; tipo: TipoStatus }> = {
  PLANEJAMENTO: { texto: 'Planejamento', tipo: 'neutro' },
  RECRUTAMENTO: { texto: 'Recrutamento', tipo: 'info' },
  EXECUCAO: { texto: 'Em execução', tipo: 'sucesso' },
  ENCERRADO: { texto: 'Encerrado', tipo: 'neutro' },
};

export const rotuloParticipacao: Record<Participacao, { texto: string; tipo: TipoStatus }> = {
  INCLUIDO: { texto: 'Participando', tipo: 'sucesso' },
  RETIRADO: { texto: 'Retirado', tipo: 'neutro' },
};

export const rotuloStatusVisita: Record<StatusVisita, { texto: string; tipo: TipoStatus }> = {
  AGENDADA: { texto: 'Agendada', tipo: 'info' },
  REALIZADA: { texto: 'Realizada', tipo: 'sucesso' },
  AUSENTE: { texto: 'Ausente', tipo: 'alerta' },
};

export const rotuloStatusSolicitacao: Record<StatusSolicitacao, { texto: string; tipo: TipoStatus }> = {
  PENDENTE: { texto: 'Em análise', tipo: 'alerta' },
  APROVADA: { texto: 'Aprovada', tipo: 'sucesso' },
  RECUSADA: { texto: 'Recusada', tipo: 'neutro' },
};
