// Regras de acesso do painel web (task 3222).
import type { Perfil } from './tipos'

export type Permissao =
  | 'verEstudos'
  | 'criarEstudos'
  | 'editarEstudos'
  | 'gerenciarUsuarios'
  | 'gerenciarCandidatos'
  | 'gerenciarVisitas'
  | 'verResultados'
  | 'registrarResultados'
  | 'verAcompanhamento'
  | 'registrarRetirada'
  | 'decidirSolicitacoes'
  | 'verPainel'
  | 'verRelatorio'

export const ROTULO_PERFIL: Record<Perfil, string> = {
  ADMINISTRADOR: 'Administrador',
  COORDENADOR: 'Coordenador',
  PESQUISADOR: 'Pesquisador',
  PARTICIPANTE: 'Participante',
}

// Texto usado na tela de "Acesso negado": "não tem permissão para <descrição>"
export const DESCRICAO_PERMISSAO: Record<Permissao, string> = {
  verEstudos: 'ver os estudos',
  criarEstudos: 'cadastrar estudos',
  editarEstudos: 'editar estudos',
  gerenciarUsuarios: 'gerenciar usuários',
  gerenciarCandidatos: 'gerenciar candidatos',
  gerenciarVisitas: 'alterar o estado das visitas',
  verResultados: 'ver os resultados das visitas',
  registrarResultados: 'registrar os resultados das visitas',
  verAcompanhamento: 'ver o histórico dos participantes',
  registrarRetirada: 'registrar a retirada de participantes',
  decidirSolicitacoes: 'decidir as solicitações dos participantes',
  verPainel: 'ver o painel de acompanhamento do estudo',
  verRelatorio: 'ver o relatório do estudo',
}

// Igual ao backend (Perfil.java e SecurityConfig.java) e ao openapi.yaml: só o PESQUISADOR
// cadastra e edita estudos (US-04.1); administrador e coordenador apenas consultam.
// Candidatos (RF08) e alteração de estado das visitas (RF13): acesso exclusivo do COORDENADOR.
// Solicitações do participante (RF19, RF20): só o coordenador lista e decide.
// Resultados (RF14): pesquisador, coordenador e administrador consultam; só o coordenador registra.
// Painel de acompanhamento (RF21, T-123/T-124): pesquisador, coordenador e administrador, só leitura.
// Relatório do estudo (RF22): pesquisador e coordenador (perfis do RF22 no documento de requisitos).
const PERMISSOES_POR_PERFIL: Record<Perfil, Permissao[]> = {
  ADMINISTRADOR: ['verEstudos', 'gerenciarUsuarios', 'verResultados', 'verAcompanhamento', 'verPainel'],
  COORDENADOR: [
    'verEstudos',
    'gerenciarCandidatos',
    'gerenciarVisitas',
    'verResultados',
    'registrarResultados',
    'verAcompanhamento',
    'registrarRetirada',
    'decidirSolicitacoes',
    'verPainel',
    'verRelatorio',
  ],
  PESQUISADOR: [
    'verEstudos',
    'criarEstudos',
    'editarEstudos',
    'verResultados',
    'verAcompanhamento',
    'verPainel',
    'verRelatorio',
  ],
  // Participante usa só o aplicativo móvel: nenhuma permissão no painel web
  PARTICIPANTE: [],
}

export function temPermissao(perfil: Perfil | null | undefined, permissao: Permissao): boolean {
  if (!perfil) return false
  // O "?? []" protege contra um perfil novo vindo do backend que o front ainda não conhece
  return (PERMISSOES_POR_PERFIL[perfil] ?? []).includes(permissao)
}
