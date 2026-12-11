import { API_URL, USE_MOCK_API } from '../../config/env';
import { SessaoExpiradaError, notificarSessaoExpirada } from '../auth/sessaoExpirada';
import type {
  EstudoParticipante,
  PedidoReagendamento,
  PedidoRetirada,
  SolicitacaoReagendamento,
  StatusSolicitacao,
  Visita,
} from './types';

/**
 * Serviço do participante (RF17 a RF20). Os dados vêm sempre do usuário do token.
 *
 * Contrato da API (openapi.yaml, tag "App do participante"):
 *   GET  /api/participantes/me/estudos   (RF17)
 *   GET  /api/participantes/me/visitas   (RF18)
 *   POST /api/participantes/me/visitas/{id}/confirmacao    (RF19)
 *   POST /api/participantes/me/visitas/{id}/reagendamento  (RF19)
 *   GET  /api/participantes/me/solicitacoes                (pedidos ainda pendentes)
 * Desligado em config/funcionalidades.ts (a tela ainda não pede o motivo que a API exige):
 *   POST /api/participantes/me/estudos/{id}/retirada       (RF20)
 * Com EXPO_PUBLIC_USE_MOCK=true, usa dados fictícios em memória.
 */
export interface ParticipanteService {
  listarEstudos(token: string): Promise<EstudoParticipante[]>;
  listarVisitas(token: string): Promise<Visita[]>;
  listarSolicitacoesReagendamento?(token: string): Promise<SolicitacaoReagendamento[]>;
  confirmarPresenca(token: string, visitaId: number): Promise<Visita>;
  solicitarReagendamento(token: string, visitaId: number, pedido: PedidoReagendamento): Promise<void>;
  solicitarRetirada(token: string, estudoId: number, pedido: PedidoRetirada): Promise<void>;
}

export class ServicoError extends Error {}

async function requisicao<T>(token: string, metodo: 'GET' | 'POST', caminho: string, corpo?: object): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method: metodo,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(corpo && { 'Content-Type': 'application/json' }),
      },
      ...(corpo && { body: JSON.stringify(corpo) }),
    });
  } catch {
    throw new ServicoError('Não foi possível conectar ao servidor. Verifique sua conexão.');
  }
  // Token vencido ou encerrado: o AuthProvider limpa a sessão e volta ao login
  if (resposta.status === 401) {
    notificarSessaoExpirada();
    throw new SessaoExpiradaError();
  }
  if (!resposta.ok) {
    throw new ServicoError(await mensagemDeErro(resposta));
  }
  return (await resposta.json()) as T;
}

// Regra de negócio recusada: mostra o texto da API (o do campo, quando houver)
async function mensagemDeErro(resposta: Response): Promise<string> {
  const padrao = 'Não foi possível concluir a operação. Tente novamente.';
  if (resposta.status !== 400 && resposta.status !== 404 && resposta.status !== 409) return padrao;
  try {
    const erro = (await resposta.json()) as { mensagem?: string; detalhes?: { mensagem?: string }[] };
    return erro.detalhes?.[0]?.mensagem ?? erro.mensagem ?? padrao;
  } catch {
    return padrao;
  }
}

interface SolicitacaoApi {
  id: number;
  tipo: string;
  status: StatusSolicitacao;
  estudo?: { id: number; titulo: string } | null;
  visita: { id: number; nome?: string; dataHora?: string; local?: string | null } | null;
  motivo?: string | null;
  dataSugerida?: string | null;
  criadaEm?: string;
  decididaEm?: string | null;
  justificativa?: string | null;
}

// A visita não diz se há pedido de reagendamento: isso vem da lista de solicitações pendentes
async function listarVisitasDaApi(token: string): Promise<Visita[]> {
  // Em sequência: com o token vencido, o aviso de sessão expirada sai uma vez só
  const visitas = await requisicao<Visita[]>(token, 'GET', '/api/participantes/me/visitas');
  const solicitacoes = await requisicao<SolicitacaoApi[]>(token, 'GET', '/api/participantes/me/solicitacoes');
  const pendentes = new Set(
    solicitacoes.filter((s) => s.tipo === 'REAGENDAMENTO' && s.status === 'PENDENTE').map((s) => s.visita?.id),
  );
  return visitas.map((v) => ({ ...v, reagendamentoSolicitado: pendentes.has(v.id) }));
}

async function listarSolicitacoesReagendamentoDaApi(token: string): Promise<SolicitacaoReagendamento[]> {
  const solicitacoes = await requisicao<SolicitacaoApi[]>(token, 'GET', '/api/participantes/me/solicitacoes');
  return solicitacoes
    .filter((s) => s.tipo === 'REAGENDAMENTO')
    .map((s) => ({
      id: s.id,
      status: s.status,
      estudoTitulo: s.estudo?.titulo ?? '',
      visitaId: s.visita?.id ?? null,
      visitaNome: s.visita?.nome ?? 'Visita',
      dataHoraVisita: s.visita?.dataHora ?? null,
      dataSugerida: s.dataSugerida ?? null,
      motivo: s.motivo ?? null,
      criadaEm: s.criadaEm ?? '',
      decididaEm: s.decididaEm ?? null,
      justificativa: s.justificativa ?? null,
    }));
}

// Marca nos estudos se já existe pedido de retirada pendente para aquele estudo
async function listarEstudosDaApi(token: string): Promise<EstudoParticipante[]> {
  const estudos = await requisicao<EstudoParticipante[]>(token, 'GET', '/api/participantes/me/estudos');
  const solicitacoes = await requisicao<SolicitacaoApi[]>(token, 'GET', '/api/participantes/me/solicitacoes');
  const retiradasPendentes = new Set(
    solicitacoes
      .filter((s) => s.tipo === 'RETIRADA' && s.status === 'PENDENTE')
      .map((s) => s.estudo?.id),
  );
  return estudos.map((e) => ({ ...e, retiradaSolicitada: retiradasPendentes.has(e.id) }));
}

const servicoApi: ParticipanteService = {
  listarEstudos: listarEstudosDaApi,
  listarVisitas: listarVisitasDaApi,
  listarSolicitacoesReagendamento: listarSolicitacoesReagendamentoDaApi,
  confirmarPresenca: (t, id) => requisicao(t, 'POST', `/api/participantes/me/visitas/${id}/confirmacao`),
  solicitarReagendamento: async (t, id, pedido) => {
    await requisicao(t, 'POST', `/api/participantes/me/visitas/${id}/reagendamento`, pedido);
  },
  solicitarRetirada: async (t, id, pedido) => {
    await requisicao(t, 'POST', `/api/participantes/me/estudos/${id}/retirada`, pedido);
  },
};

// Data e hora ISO (sem fuso) a tantos dias de hoje, para o modo simulado sempre ter visitas futuras
function diasDeHoje(dias: number, hora = '09:00'): string {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  const dia = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
  return `${dia}T${hora}:00`;
}

/** Dados fictícios para o modo simulado (EXPO_PUBLIC_USE_MOCK=true), no mesmo formato da API. */
export function criarServicoMock(atrasoMs = 300): ParticipanteService {
  const visitas: Visita[] = [
    { id: 1, estudoId: 1, estudoTitulo: 'Estudo de exemplo A', nome: 'Visita inicial', dataHora: diasDeHoje(-20, '10:00'), local: 'Ambulatório (fictício), sala 3', status: 'REALIZADA' },
    { id: 2, estudoId: 1, estudoTitulo: 'Estudo de exemplo A', nome: 'Retorno de 7 dias', dataHora: diasDeHoje(-13), local: 'Ambulatório (fictício), sala 3', status: 'AUSENTE' },
    { id: 3, estudoId: 1, estudoTitulo: 'Estudo de exemplo A', nome: 'Retorno de 30 dias', dataHora: diasDeHoje(10), local: 'Ambulatório (fictício), sala 3', status: 'AGENDADA' },
    { id: 4, estudoId: 1, estudoTitulo: 'Estudo de exemplo A', nome: 'Visita final', dataHora: diasDeHoje(70, '14:30'), local: null, status: 'AGENDADA' },
  ];
  const estudos: EstudoParticipante[] = [
    {
      id: 1,
      titulo: 'Estudo de exemplo A',
      responsavel: 'Pesquisador Demo',
      estado: 'EXECUCAO',
      dataInicio: diasDeHoje(-40).slice(0, 10),
      dataFim: null,
      candidatoId: 10,
      participacao: 'INCLUIDO',
      dataInclusao: diasDeHoje(-21).slice(0, 10),
      retiradaEm: null,
      proximaVisita: { id: 3, nome: 'Retorno de 30 dias', dataHora: diasDeHoje(10) },
    },
    {
      id: 2,
      titulo: 'Estudo de exemplo B',
      responsavel: 'Pesquisador Demo',
      estado: 'ENCERRADO',
      dataInicio: diasDeHoje(-300).slice(0, 10),
      dataFim: diasDeHoje(-120).slice(0, 10),
      candidatoId: 11,
      participacao: 'RETIRADO',
      dataInclusao: diasDeHoje(-290).slice(0, 10),
      retiradaEm: diasDeHoje(-200),
      proximaVisita: null,
    },
  ];
  const solicitacoes: SolicitacaoReagendamento[] = [];
  let proximoIdSolicitacao = 1;
  const espera = () => new Promise((r) => setTimeout(r, atrasoMs));
  const atualizarVisita = async (id: number, campos: Partial<Visita>) => {
    await espera();
    const v = visitas.find((x) => x.id === id);
    if (!v) throw new ServicoError('Visita não encontrada.');
    Object.assign(v, campos);
    return { ...v };
  };
  return {
    listarEstudos: async () => (await espera(), estudos.map((e) => ({ ...e }))),
    listarVisitas: async () => (await espera(), visitas.map((v) => ({ ...v }))),
    listarSolicitacoesReagendamento: async () => (await espera(), solicitacoes.map((s) => ({ ...s }))),
    confirmarPresenca: (_t, id) => atualizarVisita(id, { presencaConfirmadaEm: diasDeHoje(0) }),
    solicitarReagendamento: async (_t, id, pedido) => {
      const v = await atualizarVisita(id, { reagendamentoSolicitado: true });
      solicitacoes.unshift({
        id: proximoIdSolicitacao++,
        status: 'PENDENTE',
        estudoTitulo: v.estudoTitulo,
        visitaId: v.id,
        visitaNome: v.nome,
        dataHoraVisita: v.dataHora,
        dataSugerida: pedido.dataSugerida,
        motivo: pedido.motivo,
        criadaEm: diasDeHoje(0),
        decididaEm: null,
        justificativa: null,
      });
    },
    solicitarRetirada: async (_t, id, pedido) => {
      await espera();
      const e = estudos.find((x) => x.id === id);
      if (!e || e.participacao !== 'INCLUIDO') {
        throw new ServicoError('Você não está incluído neste estudo.');
      }
      if (e.estado === 'ENCERRADO') {
        throw new ServicoError('Não é possível solicitar retirada de um estudo encerrado.');
      }
      if (e.retiradaSolicitada) {
        throw new ServicoError(
          'Já existe um pedido de retirada deste estudo aguardando a decisão do coordenador.',
        );
      }
      if (!pedido.motivo.trim()) {
        throw new ServicoError('Informe o motivo da retirada.');
      }
      e.retiradaSolicitada = true;
    },
  };
}

export const participanteService: ParticipanteService = USE_MOCK_API ? criarServicoMock() : servicoApi;
