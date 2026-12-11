import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buscarEstudo } from '../estudos/estudosService'
import type { Estudo } from '../estudos/tipos'
import { VisitasConfirmacoesPage } from './VisitasConfirmacoesPage'
import {
  decidirReagendamento,
  listarVisitasDoEstudo,
  type VisitaCoordenador,
} from './visitasService'

vi.mock('../estudos/estudosService', () => ({ buscarEstudo: vi.fn() }))
vi.mock('./visitasService', async (importOriginal) => {
  const original = await importOriginal<typeof import('./visitasService')>()
  return {
    ...original,
    listarVisitasDoEstudo: vi.fn(),
    decidirReagendamento: vi.fn(),
  }
})

const ESTUDO: Estudo = {
  id: 1,
  titulo: 'Estudo Vacina A',
  objetivo: 'Avaliar segurança',
  responsavel: { id: 2, nome: 'Ana Pesquisadora' },
  dataInicio: '2026-11-10',
  dataFim: null,
  limiteParticipantes: 30,
  estado: 'EXECUCAO',
}

const VISITAS: VisitaCoordenador[] = [
  {
    id: 500,
    estudoId: 1,
    participanteId: 10,
    participanteNome: 'Maria Souza',
    participanteEmail: 'maria@exemplo.test',
    visitaPrevistaId: 100,
    visitaPrevistaNome: 'Visita de acompanhamento',
    dataHora: '2026-11-20T09:00:00',
    local: 'Sala 204',
    status: 'AGENDADA',
    presencaConfirmada: false,
    presencaConfirmadaEm: null,
    reagendamentoPendente: {
      id: 700,
      justificativa: 'Tenho consulta médica no mesmo horário',
      status: 'PENDENTE',
      criadoEm: '2026-11-18T10:00:00',
    },
  },
  {
    id: 501,
    estudoId: 1,
    participanteId: 11,
    participanteNome: 'João Lima',
    participanteEmail: 'joao@exemplo.test',
    visitaPrevistaId: 100,
    visitaPrevistaNome: 'Visita de acompanhamento',
    dataHora: '2026-11-21T10:30:00',
    local: 'Sala 204',
    status: 'AGENDADA',
    presencaConfirmada: true,
    presencaConfirmadaEm: '2026-11-18T09:00:00',
    reagendamentoPendente: null,
  },
]

function renderizar() {
  const usuario = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/estudos/1/visitas']}>
      <Routes>
        <Route path="/estudos/:estudoId/visitas" element={<VisitasConfirmacoesPage />} />
      </Routes>
    </MemoryRouter>,
  )
  return usuario
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(buscarEstudo).mockResolvedValue(ESTUDO)
  vi.mocked(listarVisitasDoEstudo).mockResolvedValue(VISITAS)
})

describe('VisitasConfirmacoesPage', () => {
  it('exibe confirmações de presença e solicitações de reagendamento com justificativa', async () => {
    renderizar()

    const linhaMaria = (await screen.findByText('Maria Souza')).closest('tr')!
    expect(within(linhaMaria).getByText('Reagendamento solicitado')).toBeInTheDocument()
    expect(
      within(linhaMaria).getByText('Justificativa: Tenho consulta médica no mesmo horário'),
    ).toBeInTheDocument()

    const linhaJoao = screen.getByText('João Lima').closest('tr')!
    expect(within(linhaJoao).getByText('Presença confirmada')).toBeInTheDocument()
  })

  it('permite ao coordenador aprovar o reagendamento informando nova data e horário', async () => {
    vi.mocked(decidirReagendamento).mockResolvedValueOnce({
      ...VISITAS[0],
      dataHora: '2026-11-24T14:30:00',
      reagendamentoPendente: null,
    })

    const usuario = renderizar()
    await screen.findByText('Maria Souza')

    await usuario.click(screen.getByRole('button', { name: 'Remarcar' }))
    const dialogo = screen.getByRole('dialog', { name: 'Aprovar reagendamento' })
    expect(within(dialogo).getByText(/Tenho consulta médica no mesmo horário/)).toBeInTheDocument()

    const campoData = within(dialogo).getByLabelText('Nova data *')
    await usuario.clear(campoData)
    await usuario.type(campoData, '2026-11-24')

    const campoHora = within(dialogo).getByLabelText('Novo horário *')
    await usuario.clear(campoHora)
    await usuario.type(campoHora, '14:30')

    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar nova data' }))

    expect(decidirReagendamento).toHaveBeenCalledWith(700, {
      decisao: 'APROVADA',
      novaDataHora: '2026-11-24T14:30:00',
    })
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Reagendamento de Maria Souza aprovado para 24/11/2026 às 14:30.',
    )
  })

  it('permite ao coordenador recusar o pedido de reagendamento', async () => {
    vi.mocked(decidirReagendamento).mockResolvedValueOnce({
      ...VISITAS[0],
      reagendamentoPendente: null,
    })

    const usuario = renderizar()
    await screen.findByText('Maria Souza')

    await usuario.click(screen.getByRole('button', { name: 'Recusar' }))

    expect(decidirReagendamento).toHaveBeenCalledWith(700, { decisao: 'RECUSADA' })
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Solicitação de reagendamento de Maria Souza recusada.',
    )
  })
})
