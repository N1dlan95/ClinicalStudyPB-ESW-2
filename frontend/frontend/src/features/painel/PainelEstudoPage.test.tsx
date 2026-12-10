import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../auth/AuthContext'
import { ExigePermissao } from '../auth/RotaProtegida'
import type { Perfil } from '../auth/tipos'
import { PainelEstudoPage } from './PainelEstudoPage'
import { buscarPainel, ErroPainelApi } from './painelService'
import type { PainelEstudo } from './tipos'

// T-125: testes de componente do painel (RF21) com o serviço simulado
vi.mock('./painelService', async (importOriginal) => {
  const original = await importOriginal<typeof import('./painelService')>()
  return { ...original, buscarPainel: vi.fn() }
})
vi.mock('../estudos/AbasEstudo', () => ({ AbasEstudo: () => null }))

const PAINEL: PainelEstudo = {
  estudo: { id: 3, titulo: 'Estudo do Sono', estado: 'EXECUCAO' },
  geradoEm: '2026-12-09T10:15:00',
  candidatosPorStatus: { CADASTRADO: 4, ELEGIVEL: 2, INELEGIVEL: 1, INCLUIDO: 6, RETIRADO: 1 },
  vagas: { ocupadas: 6, limite: 10 },
  visitasPorStatus: { AGENDADA: 5, REALIZADA: 8, AUSENTE: 2, CANCELADA: 1 },
  solicitacoesPendentes: 3,
}

const VAZIO: PainelEstudo = {
  estudo: { id: 3, titulo: 'Estudo do Sono', estado: 'PLANEJAMENTO' },
  geradoEm: '2026-12-09T10:15:00',
  candidatosPorStatus: { CADASTRADO: 0, ELEGIVEL: 0, INELEGIVEL: 0, INCLUIDO: 0, RETIRADO: 0 },
  vagas: { ocupadas: 0, limite: 10 },
  visitasPorStatus: { AGENDADA: 0, REALIZADA: 0, AUSENTE: 0, CANCELADA: 0 },
  solicitacoesPendentes: 0,
}

function renderizarComo(perfil: Perfil) {
  return render(
    <AuthContext.Provider
      value={{
        usuario: { id: 1, nome: 'Usuário', email: 'u@clinicalstudypb.test', perfil },
        token: 't',
        autenticado: true,
        entrar: () => {},
        sair: () => {},
      }}
    >
      <MemoryRouter initialEntries={['/estudos/3/painel']}>
        <Routes>
          <Route
            path="/estudos/:id/painel"
            element={
              <ExigePermissao permissao="verPainel">
                <PainelEstudoPage />
              </ExigePermissao>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

function cartao(titulo: string) {
  return screen.getByRole('heading', { name: titulo }).closest('section') as HTMLElement
}

describe('PainelEstudoPage', () => {
  afterEach(cleanup)

  beforeEach(() => {
    vi.mocked(buscarPainel).mockReset()
  })

  it('mostra o carregamento enquanto busca os números', async () => {
    vi.mocked(buscarPainel).mockReturnValue(new Promise(() => {}))
    renderizarComo('COORDENADOR')
    expect(screen.getByRole('heading', { name: 'Carregando painel…' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Atualizar' })).toBeDisabled()
  })

  it('exibe os números de candidatos, vagas, visitas e solicitações', async () => {
    vi.mocked(buscarPainel).mockResolvedValue(PAINEL)
    renderizarComo('COORDENADOR')
    expect(await screen.findByText('Atualizado em 09/12/2026 10:15')).toBeInTheDocument()
    expect(buscarPainel).toHaveBeenCalledWith(3)
    expect(screen.getByText(/Estudo do Sono/, { selector: 'nav' })).toBeInTheDocument()
    expect(screen.getByText('Em execução')).toBeInTheDocument()

    const candidatos = cartao('Candidatos por status')
    expect(within(candidatos).getByTestId('total-candidatos')).toHaveTextContent('14 candidatos')
    expect(within(candidatos).getByLabelText('Cadastrado: 4')).toBeInTheDocument()
    expect(within(candidatos).getByLabelText('Elegível: 2')).toBeInTheDocument()
    expect(within(candidatos).getByLabelText('Inelegível: 1')).toBeInTheDocument()
    expect(within(candidatos).getByLabelText('Incluído: 6')).toBeInTheDocument()
    expect(within(candidatos).getByLabelText('Retirado: 1')).toBeInTheDocument()

    const vagas = cartao('Vagas ocupadas')
    expect(within(vagas).getByTestId('vagas')).toHaveTextContent('6 de 10 vagas')
    expect(within(vagas).getByText('4 vagas livres (60% ocupado).')).toBeInTheDocument()
    expect(within(vagas).getByText('1 participante retirado')).toBeInTheDocument()
    expect(within(vagas).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '6')

    const visitas = cartao('Visitas realizadas x pendentes')
    expect(within(visitas).getByTestId('visitas')).toHaveTextContent('8 realizadas · 5 pendentes')
    expect(within(visitas).getByLabelText('Ausente: 2')).toBeInTheDocument()
    expect(within(visitas).getByLabelText('Cancelada: 1')).toBeInTheDocument()

    expect(within(cartao('Solicitações pendentes')).getByTestId('solicitacoes')).toHaveTextContent('3 pendentes')
  })

  it('avisa quando as vagas estão esgotadas', async () => {
    vi.mocked(buscarPainel).mockResolvedValue({ ...PAINEL, vagas: { ocupadas: 10, limite: 10 } })
    renderizarComo('PESQUISADOR')
    const vagas = await screen.findByRole('heading', { name: 'Vagas ocupadas' })
    expect(within(vagas.closest('section') as HTMLElement).getByText(/Vagas esgotadas/)).toBeInTheDocument()
  })

  it('mostra o estado vazio quando o estudo ainda não tem candidatos, visitas nem solicitações', async () => {
    vi.mocked(buscarPainel).mockResolvedValue(VAZIO)
    renderizarComo('COORDENADOR')
    expect(await screen.findByRole('heading', { name: 'Nenhum dado de acompanhamento ainda' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Candidatos por status' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver candidatos' })).toHaveAttribute('href', '/estudos/3/candidatos')
  })

  it('no estado vazio, não oferece o atalho de candidatos a quem não gerencia candidatos', async () => {
    vi.mocked(buscarPainel).mockResolvedValue(VAZIO)
    renderizarComo('PESQUISADOR')
    await screen.findByRole('heading', { name: 'Nenhum dado de acompanhamento ainda' })
    expect(screen.queryByRole('link', { name: 'Ver candidatos' })).not.toBeInTheDocument()
  })

  it('mostra o erro da API e tenta de novo', async () => {
    vi.mocked(buscarPainel)
      .mockRejectedValueOnce(new ErroPainelApi('Não foi possível falar com o servidor. Tente novamente.', null, null))
      .mockResolvedValueOnce(PAINEL)
    renderizarComo('COORDENADOR')
    const alerta = await screen.findByRole('alert')
    expect(within(alerta).getByText('Não foi possível carregar o painel')).toBeInTheDocument()
    expect(within(alerta).getByText('Não foi possível falar com o servidor. Tente novamente.')).toBeInTheDocument()
    fireEvent.click(within(alerta).getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('heading', { name: 'Candidatos por status' })).toBeInTheDocument()
    expect(buscarPainel).toHaveBeenCalledTimes(2)
  })

  it('o botão Atualizar busca os números de novo', async () => {
    vi.mocked(buscarPainel)
      .mockResolvedValueOnce(PAINEL)
      .mockResolvedValueOnce({ ...PAINEL, solicitacoesPendentes: 0 })
    renderizarComo('COORDENADOR')
    expect(await screen.findByTestId('solicitacoes')).toHaveTextContent('3 pendentes')
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }))
    expect(await screen.findByText('Nenhum pedido de reagendamento ou de retirada aguardando decisão.')).toBeInTheDocument()
  })

  describe('visibilidade por perfil', () => {
    it('coordenador vê os atalhos para candidatos, agenda e solicitações', async () => {
      vi.mocked(buscarPainel).mockResolvedValue(PAINEL)
      renderizarComo('COORDENADOR')
      await screen.findByRole('heading', { name: 'Candidatos por status' })
      expect(screen.getByRole('link', { name: 'Ver candidatos' })).toHaveAttribute('href', '/estudos/3/candidatos')
      expect(screen.getByRole('link', { name: 'Ver agenda' })).toHaveAttribute('href', '/estudos/3/agenda')
      expect(screen.getByRole('link', { name: 'Decidir solicitações' })).toHaveAttribute('href', '/estudos/3/solicitacoes')
    })

    it.each<Perfil>(['PESQUISADOR', 'ADMINISTRADOR'])(
      '%s vê os números, mas sem os atalhos exclusivos do coordenador',
      async (perfil) => {
        vi.mocked(buscarPainel).mockResolvedValue(PAINEL)
        renderizarComo(perfil)
        await screen.findByRole('heading', { name: 'Candidatos por status' })
        expect(screen.getByTestId('solicitacoes')).toHaveTextContent('3 pendentes')
        expect(screen.getByRole('link', { name: 'Ver agenda' })).toBeInTheDocument()
        expect(screen.queryByRole('link', { name: 'Ver candidatos' })).not.toBeInTheDocument()
        expect(screen.queryByRole('link', { name: 'Decidir solicitações' })).not.toBeInTheDocument()
      },
    )

    it('participante recebe acesso negado e o painel não é consultado', () => {
      renderizarComo('PARTICIPANTE')
      expect(screen.getByRole('heading', { name: 'Acesso negado' })).toBeInTheDocument()
      expect(buscarPainel).not.toHaveBeenCalled()
    })
  })
})
