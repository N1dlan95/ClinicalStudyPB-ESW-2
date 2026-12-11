import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buscarEstudo } from '../estudos/estudosService'
import type { Estudo } from '../estudos/tipos'
import { CandidatoDetalhePage } from './CandidatoDetalhePage'
import { ErroCandidatoApi, buscarCandidato, contarIncluidos, incluirCandidato, registrarConsentimento } from './candidatosService'
import type { Candidato } from './tipos'

vi.mock('../estudos/estudosService', () => ({ buscarEstudo: vi.fn() }))
vi.mock('./candidatosService', async (importOriginal) => {
  const original = await importOriginal<typeof import('./candidatosService')>()
  return { ...original, buscarCandidato: vi.fn(), registrarConsentimento: vi.fn(), contarIncluidos: vi.fn(), incluirCandidato: vi.fn() }
})

const ESTUDO: Estudo = {
  id: 7,
  titulo: 'Estudo de adesão ao tratamento',
  objetivo: 'Avaliar a adesão',
  responsavel: { id: 2, nome: 'Ana Pesquisadora' },
  dataInicio: '2026-11-10',
  dataFim: null,
  limiteParticipantes: 40,
  estado: 'RECRUTAMENTO',
}

const ELEGIVEL: Candidato = {
  id: 3,
  nome: 'Ana Ribeiro',
  email: 'ana.ribeiro@exemplo.test',
  telefone: null,
  dataNascimento: '1995-05-22',
  status: 'ELEGIVEL',
  consentimento: null,
}

function renderizar() {
  return render(
    <MemoryRouter initialEntries={['/estudos/7/candidatos/3']}>
      <Routes>
        <Route path="/estudos/:estudoId/candidatos/:id" element={<CandidatoDetalhePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(buscarEstudo).mockResolvedValue(ESTUDO)
  vi.mocked(buscarCandidato).mockResolvedValue(ELEGIVEL)
  vi.mocked(contarIncluidos).mockResolvedValue(18)
})

describe('CandidatoDetalhePage – consentimento', () => {
  it('mostra os dados e a ação de registrar para candidato elegível sem consentimento', async () => {
    renderizar()

    expect(await screen.findByRole('heading', { name: 'Ana Ribeiro' })).toBeInTheDocument()
    expect(screen.getByText('ana.ribeiro@exemplo.test')).toBeInTheDocument()
    expect(screen.getByText('22/05/1995')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Registrar consentimento' })).toBeInTheDocument()
  })

  it('pede confirmação e só registra depois de confirmar', async () => {
    vi.mocked(registrarConsentimento).mockResolvedValue({
      ...ELEGIVEL,
      consentimento: { registradoEm: '2026-11-04T10:00:00-03:00', registradoPor: 'Carlos Coordenador' },
    })
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Registrar consentimento' }))
    const dialogo = screen.getByRole('dialog', { name: 'Registrar consentimento?' })
    expect(within(dialogo).getByText(/Ana Ribeiro concordou em participar/)).toBeInTheDocument()
    expect(registrarConsentimento).not.toHaveBeenCalled()

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar registro' }))

    expect(registrarConsentimento).toHaveBeenCalledWith(7, 3)
    expect(await screen.findByText(/em 04\/11\/2026 por Carlos Coordenador/)).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Consentimento registrado.')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Registrar consentimento' })).not.toBeInTheDocument()
  })

  it('fecha a confirmação ao cancelar, sem registrar', async () => {
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Registrar consentimento' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(registrarConsentimento).not.toHaveBeenCalled()
  })

  it('mostra a mensagem do backend quando o registro é recusado', async () => {
    vi.mocked(registrarConsentimento).mockRejectedValue(
      new ErroCandidatoApi('O consentimento já foi registrado', 409, 'CONSENTIMENTO_JA_REGISTRADO', {}),
    )
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Registrar consentimento' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar registro' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível registrar o consentimento. O consentimento já foi registrado',
    )
  })

  it('mostra a data quando o consentimento já existe', async () => {
    vi.mocked(buscarCandidato).mockResolvedValue({
      ...ELEGIVEL,
      consentimento: { registradoEm: '2026-10-30', registradoPor: null },
    })
    renderizar()

    expect(await screen.findByText(/em 30\/10\/2026/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Registrar consentimento' })).not.toBeInTheDocument()
  })

  it('não oferece o registro para candidato que não está elegível', async () => {
    vi.mocked(buscarCandidato).mockResolvedValue({ ...ELEGIVEL, status: 'INELEGIVEL' })
    renderizar()

    expect(await screen.findByText(/só pode ser registrado para candidato elegível/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Registrar consentimento' })).not.toBeInTheDocument()
  })
})

const COM_CONSENTIMENTO: Candidato = {
  ...ELEGIVEL,
  consentimento: { registradoEm: '2026-11-03', registradoPor: 'Carlos Coordenador' },
}

describe('CandidatoDetalhePage – inclusão', () => {
  it('pede o consentimento antes de liberar a inclusão', async () => {
    renderizar()

    expect(await screen.findByText('18 de 40 vagas')).toBeInTheDocument()
    expect(screen.getByText('Registre o consentimento do candidato antes de incluir.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Incluir no estudo' })).toBeDisabled()
  })

  it('inclui após confirmar e mostra as vagas ocupadas', async () => {
    vi.mocked(buscarCandidato)
      .mockResolvedValueOnce(COM_CONSENTIMENTO)
      .mockResolvedValueOnce({ ...COM_CONSENTIMENTO, status: 'INCLUIDO', dataInclusao: '2026-11-04' })
    vi.mocked(incluirCandidato).mockResolvedValue({ vagasOcupadas: 19, limiteParticipantes: 40 })
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Incluir no estudo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar inclusão' }))

    expect(incluirCandidato).toHaveBeenCalledWith(3)
    expect(await screen.findByText('19 de 40 vagas')).toBeInTheDocument()
    expect(screen.getByText(/em 04\/11\/2026/)).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Candidato incluído no estudo.')
    expect(screen.queryByRole('button', { name: 'Incluir no estudo' })).not.toBeInTheDocument()
  })

  it('bloqueia a inclusão com vagas esgotadas', async () => {
    vi.mocked(buscarCandidato).mockResolvedValue(COM_CONSENTIMENTO)
    vi.mocked(contarIncluidos).mockResolvedValue(40)
    renderizar()

    expect(await screen.findByText(/Todas as vagas do estudo estão ocupadas/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Incluir no estudo' })).toBeDisabled()
  })

  it('bloqueia a inclusão com o estudo fora de recrutamento', async () => {
    vi.mocked(buscarCandidato).mockResolvedValue(COM_CONSENTIMENTO)
    vi.mocked(buscarEstudo).mockResolvedValue({ ...ESTUDO, estado: 'EXECUCAO' })
    renderizar()

    expect(await screen.findByText('A inclusão só fica liberada quando o estudo estiver em Recrutamento.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Incluir no estudo' })).toBeDisabled()
  })

  it('mostra a mensagem do bloqueio quando a API recusa a inclusão', async () => {
    vi.mocked(buscarCandidato).mockResolvedValue(COM_CONSENTIMENTO)
    vi.mocked(incluirCandidato).mockRejectedValue(
      new ErroCandidatoApi('A operação conflita com uma regra do estudo.', 409, 'CONSENTIMENTO_NAO_REGISTRADO', {}),
    )
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Incluir no estudo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar inclusão' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Consentimento não registrado. Registre o consentimento do candidato antes de incluir.',
    )
  })

  it('abre diálogo com e-mail, senha inicial, botão Copiar e aviso quando contaCriada é true', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    vi.mocked(buscarCandidato)
      .mockResolvedValueOnce(COM_CONSENTIMENTO)
      .mockResolvedValueOnce({ ...COM_CONSENTIMENTO, status: 'INCLUIDO', dataInclusao: '2026-11-04' })
    vi.mocked(incluirCandidato).mockResolvedValue({
      vagasOcupadas: 19,
      limiteParticipantes: 40,
      acesso: {
        email: 'ana.ribeiro@exemplo.test',
        contaCriada: true,
        senhaInicial: 'Part#2026',
      },
    })

    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Incluir no estudo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar inclusão' }))

    const dialogo = await screen.findByRole('dialog', { name: 'Acesso do participante criado' })
    expect(within(dialogo).getByText('ana.ribeiro@exemplo.test')).toBeInTheDocument()
    expect(within(dialogo).getByText('Part#2026')).toBeInTheDocument()
    expect(
      within(dialogo).getByText('Esta senha é exibida apenas uma vez. Entregue ao participante.'),
    ).toBeInTheDocument()

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Copiar' }))
    expect(writeText).toHaveBeenCalledWith('E-mail: ana.ribeiro@exemplo.test\nSenha inicial: Part#2026')
    expect(within(dialogo).getByRole('button', { name: 'Copiado!' })).toBeInTheDocument()

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('Conta de acesso vinculada')).toBeInTheDocument()
  })

  it('mostra mensagem de conta já existente quando contaCriada é false, sem abrir diálogo de senha', async () => {
    vi.mocked(buscarCandidato)
      .mockResolvedValueOnce(COM_CONSENTIMENTO)
      .mockResolvedValueOnce({ ...COM_CONSENTIMENTO, status: 'INCLUIDO', dataInclusao: '2026-11-04' })
    vi.mocked(incluirCandidato).mockResolvedValue({
      vagasOcupadas: 19,
      limiteParticipantes: 40,
      acesso: {
        email: 'ana.ribeiro@exemplo.test',
        contaCriada: false,
        senhaInicial: null,
      },
    })

    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Incluir no estudo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar inclusão' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'O participante já tinha conta; ele usa o mesmo acesso.',
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('Conta de acesso vinculada')).toBeInTheDocument()
  })

  it('exibe o selo Conta de acesso vinculada quando o candidato já está INCLUIDO', async () => {
    vi.mocked(buscarCandidato).mockResolvedValue({
      ...COM_CONSENTIMENTO,
      status: 'INCLUIDO',
      dataInclusao: '2026-11-04',
    })

    renderizar()

    expect(await screen.findByText('Conta de acesso vinculada')).toBeInTheDocument()
  })

  it('trata o erro CONTA_COM_OUTRO_PERFIL com mensagem clara', async () => {
    vi.mocked(buscarCandidato).mockResolvedValue(COM_CONSENTIMENTO)
    vi.mocked(incluirCandidato).mockRejectedValue(
      new ErroCandidatoApi(
        'A operação conflita com uma regra do estudo.',
        409,
        'CONTA_COM_OUTRO_PERFIL',
        {},
      ),
    )

    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: 'Incluir no estudo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar inclusão' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'E-mail já vinculado a outro perfil. Já existe uma conta cadastrada com este e-mail para outro perfil do sistema.',
    )
  })
})
