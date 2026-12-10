import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../auth/AuthContext'
import { AuthProvider } from '../auth/AuthProvider'
import { ExigePermissao } from '../auth/RotaProtegida'
import type { Perfil, Sessao } from '../auth/tipos'
import { AbasEstudo } from '../estudos/AbasEstudo'
import { listarEstudos } from '../estudos/estudosService'
import type { Estudo } from '../estudos/tipos'
import { baixarCsv } from './csv'
import { RelatorioEstudoPage } from './RelatorioEstudoPage'
import { buscarRelatorio, ErroRelatorioApi } from './relatorioService'
import type { RelatorioEstudo } from './tipos'

// Testes de componente da tela do relatório (RF22, T-128)

vi.mock('../estudos/estudosService', () => ({ listarEstudos: vi.fn() }))
vi.mock('./relatorioService', async (importOriginal) => {
  const original = await importOriginal<typeof import('./relatorioService')>()
  return { ...original, buscarRelatorio: vi.fn() }
})
vi.mock('./csv', async (importOriginal) => {
  const original = await importOriginal<typeof import('./csv')>()
  return { ...original, baixarCsv: vi.fn() }
})

function estudo(id: number, titulo: string): Estudo {
  return {
    id,
    titulo,
    objetivo: 'Objetivo do estudo',
    responsavel: { id: 2, nome: 'Ana Pesquisadora' },
    dataInicio: '2026-11-10',
    dataFim: null,
    limiteParticipantes: 30,
    estado: 'EXECUCAO',
  }
}

const ESTUDOS: Estudo[] = [estudo(1, 'Estudo da vacina A'), estudo(2, 'Estudo do tratamento B')]

const RELATORIO: RelatorioEstudo = {
  estudo: { id: 1, titulo: 'Estudo da vacina A', estado: 'EXECUCAO', limiteParticipantes: 30 },
  geradoEm: '2026-12-07T10:30:00',
  recrutamento: { cadastrados: 12, elegiveis: 3, inelegiveis: 2, incluidos: 5, retirados: 2 },
  visitas: { agendadas: 4, realizadas: 6, ausentes: 2, canceladas: 1 },
  taxaComparecimento: 0.75,
  retiradas: [
    { candidatoId: 10, nome: 'Maria Souza', registradaEm: '2026-11-30T14:00:00', motivo: 'Mudou de cidade' },
    { candidatoId: 11, nome: 'João Lima', registradaEm: '2026-11-28T09:15:00', motivo: 'Efeito adverso' },
  ],
}

function renderizar(perfil: 'PESQUISADOR' | 'COORDENADOR' = 'PESQUISADOR', rota = '/estudos/1/relatorio') {
  const sessao: Sessao = {
    token: 'token-de-teste',
    usuario: { id: 2, nome: 'Usuário de teste', email: 'usuario@clinicalstudypb.test', perfil },
  }
  localStorage.setItem('clinicalstudypb.sessao', JSON.stringify(sessao))
  const usuario = userEvent.setup()
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[rota]}>
        <Routes>
          <Route path="/estudos/:id/relatorio" element={<RelatorioEstudoPage />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
  return usuario
}

// Cartão de indicador pelo rótulo (ex.: "Incluídos")
function cartao(rotulo: string): HTMLElement {
  return screen.getByText(rotulo, { selector: 'small' }).closest('.agenda-indicador') as HTMLElement
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listarEstudos).mockResolvedValue(ESTUDOS)
  vi.mocked(buscarRelatorio).mockResolvedValue(RELATORIO)
})

describe('RelatorioEstudoPage', () => {
  it('exibe o estado carregando e deixa os botões desabilitados', () => {
    vi.mocked(buscarRelatorio).mockReturnValue(new Promise(() => {}))
    renderizar()

    expect(screen.getByText('Carregando relatório…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Imprimir' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Baixar CSV' })).toBeDisabled()
  })

  it('mostra o cabeçalho com o estudo, o estado e a data de geração', async () => {
    renderizar()

    expect(await screen.findByText('Estudo da vacina A · gerado em 07/12/2026 10:30')).toBeInTheDocument()
    expect(screen.getByText('Em execução')).toBeInTheDocument()
    expect(buscarRelatorio).toHaveBeenCalledWith(1)
  })

  it('mostra o funil de recrutamento com a ocupação das vagas', async () => {
    renderizar()
    await screen.findByRole('heading', { name: 'Recrutamento' })

    expect(within(cartao('Cadastrados')).getByText('12')).toBeInTheDocument()
    expect(within(cartao('Elegíveis')).getByText('3')).toBeInTheDocument()
    expect(within(cartao('Inelegíveis')).getByText('2')).toBeInTheDocument()
    expect(within(cartao('Incluídos')).getByText('5')).toBeInTheDocument()
    expect(within(cartao('Incluídos')).getByText('5 de 30 vagas')).toBeInTheDocument()
    expect(within(cartao('Retirados')).getByText('2')).toBeInTheDocument()
  })

  it('mostra as visitas por status e a taxa de comparecimento', async () => {
    renderizar()
    await screen.findByRole('heading', { name: 'Visitas' })

    expect(within(cartao('Agendadas')).getByText('4')).toBeInTheDocument()
    expect(within(cartao('Realizadas')).getByText('6')).toBeInTheDocument()
    expect(within(cartao('Ausentes')).getByText('2')).toBeInTheDocument()
    expect(within(cartao('Canceladas')).getByText('1')).toBeInTheDocument()
    expect(within(cartao('Taxa de comparecimento')).getByText('75,0%')).toBeInTheDocument()
    expect(screen.getByText('13 visitas registradas no estudo')).toBeInTheDocument()
  })

  it('indica quando ainda não há visitas concluídas para a taxa', async () => {
    vi.mocked(buscarRelatorio).mockResolvedValueOnce({
      ...RELATORIO,
      visitas: { agendadas: 1, realizadas: 0, ausentes: 0, canceladas: 0 },
      taxaComparecimento: null,
    })
    renderizar()
    await screen.findByRole('heading', { name: 'Visitas' })

    const taxa = cartao('Taxa de comparecimento')
    expect(within(taxa).getByText('—')).toBeInTheDocument()
    expect(within(taxa).getByText('Sem visitas concluídas')).toBeInTheDocument()
    expect(screen.getByText('1 visita registrada no estudo')).toBeInTheDocument()
  })

  it('lista as retiradas com data e motivo', async () => {
    renderizar()

    const linhaMaria = (await screen.findByText('Maria Souza')).closest('tr')!
    expect(within(linhaMaria).getByText('30/11/2026 14:00')).toBeInTheDocument()
    expect(within(linhaMaria).getByText('Mudou de cidade')).toBeInTheDocument()

    const linhaJoao = screen.getByText('João Lima').closest('tr')!
    expect(within(linhaJoao).getByText('Efeito adverso')).toBeInTheDocument()
  })

  it('avisa quando nenhum participante foi retirado', async () => {
    vi.mocked(buscarRelatorio).mockResolvedValueOnce({ ...RELATORIO, retiradas: [] })
    renderizar()

    expect(await screen.findByText('Nenhum participante foi retirado deste estudo.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('exibe o estado vazio quando o estudo não tem candidatos', async () => {
    vi.mocked(buscarRelatorio).mockResolvedValueOnce({
      ...RELATORIO,
      recrutamento: { cadastrados: 0, elegiveis: 0, inelegiveis: 0, incluidos: 0, retirados: 0 },
      visitas: { agendadas: 0, realizadas: 0, ausentes: 0, canceladas: 0 },
      taxaComparecimento: null,
      retiradas: [],
    })
    renderizar()

    expect(await screen.findByText('Ainda não há dados para o relatório')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Recrutamento' })).not.toBeInTheDocument()
  })

  it('exibe o erro e carrega de novo ao clicar em "Tentar novamente"', async () => {
    vi.mocked(buscarRelatorio).mockRejectedValueOnce(new ErroRelatorioApi('Estudo não encontrado.', 404, null))
    const usuario = renderizar()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o relatório. Estudo não encontrado.',
    )
    expect(screen.getByRole('button', { name: 'Baixar CSV' })).toBeDisabled()

    await usuario.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    expect(await screen.findByRole('heading', { name: 'Recrutamento' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(buscarRelatorio).toHaveBeenCalledTimes(2)
  })

  it('troca de estudo pela seleção', async () => {
    const usuario = renderizar()
    const selecao = await screen.findByRole('combobox', { name: 'Estudo' })
    expect(selecao).toHaveValue('1')

    await usuario.selectOptions(selecao, '2')

    expect(buscarRelatorio).toHaveBeenLastCalledWith(2)
  })

  it('não mostra a seleção quando há só um estudo', async () => {
    vi.mocked(listarEstudos).mockResolvedValueOnce([ESTUDOS[0]])
    renderizar()

    await screen.findByRole('heading', { name: 'Recrutamento' })
    expect(screen.queryByRole('combobox', { name: 'Estudo' })).not.toBeInTheDocument()
  })

  it('continua mostrando o relatório se a lista de estudos falhar', async () => {
    vi.mocked(listarEstudos).mockRejectedValueOnce(new Error('falha'))
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Recrutamento' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('abre a impressão do navegador ao clicar em "Imprimir"', async () => {
    const imprimir = vi.fn()
    window.print = imprimir
    const usuario = renderizar()
    await screen.findByRole('heading', { name: 'Recrutamento' })

    await usuario.click(screen.getByRole('button', { name: 'Imprimir' }))

    expect(imprimir).toHaveBeenCalledTimes(1)
  })

  it('baixa o CSV do relatório ao clicar em "Baixar CSV"', async () => {
    const usuario = renderizar()
    await screen.findByRole('heading', { name: 'Recrutamento' })

    await usuario.click(screen.getByRole('button', { name: 'Baixar CSV' }))

    expect(baixarCsv).toHaveBeenCalledTimes(1)
    const [conteudo, nomeArquivo] = vi.mocked(baixarCsv).mock.calls[0]
    expect(conteudo).toContain('Relatório do estudo;Estudo da vacina A')
    expect(conteudo).toContain('Maria Souza;30/11/2026 14:00;Mudou de cidade')
    expect(nomeArquivo).toMatch(/^relatorio-estudo-1-\d{4}-\d{2}-\d{2}\.csv$/)
  })

  it('marca a aba "Relatório" como ativa', async () => {
    renderizar('COORDENADOR')
    await screen.findByRole('heading', { name: 'Recrutamento' })

    const aba = within(screen.getByRole('navigation', { name: 'Seções do estudo' })).getByRole('link', {
      name: 'Relatório',
    })
    expect(aba).toHaveAttribute('href', '/estudos/1/relatorio')
    expect(aba).toHaveClass('abas-estudo__item--ativo')
  })
})

// A rota fica atrás de ExigePermissao "verRelatorio" (AppRoutes); RF22 é do pesquisador e do coordenador
describe('acesso ao relatório por perfil', () => {
  function renderizarComo(perfil: Perfil) {
    render(
      <AuthContext.Provider
        value={{
          usuario: { id: 1, nome: 'Usuário', email: 'u@clinicalstudypb.test', perfil },
          token: 't',
          autenticado: true,
          entrar: () => {},
          sair: () => {},
        }}
      >
        <MemoryRouter>
          <AbasEstudo estudoId={1} ativa="criterios" />
          <ExigePermissao permissao="verRelatorio">
            <p>Tela do relatório</p>
          </ExigePermissao>
        </MemoryRouter>
      </AuthContext.Provider>,
    )
  }

  it.each<Perfil>(['PESQUISADOR', 'COORDENADOR'])('libera a tela e a aba para o perfil %s', (perfil) => {
    renderizarComo(perfil)
    expect(screen.getByText('Tela do relatório')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Relatório' })).toHaveAttribute('href', '/estudos/1/relatorio')
  })

  it.each<Perfil>(['ADMINISTRADOR', 'PARTICIPANTE'])('bloqueia o perfil %s e esconde a aba', (perfil) => {
    renderizarComo(perfil)
    expect(screen.queryByText('Tela do relatório')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Acesso negado' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Relatório' })).not.toBeInTheDocument()
  })
})
