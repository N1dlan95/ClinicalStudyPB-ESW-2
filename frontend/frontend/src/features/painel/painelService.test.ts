import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import { buscarPainel, painelVazio, totalCandidatos, totalVisitas } from './painelService'
import type { PainelEstudo } from './tipos'

vi.mock('../../services/api', () => ({
  api: { get: vi.fn() },
}))

const apiMock = vi.mocked(api, true)

function erroDaApi(status: number, corpo: object) {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('erro', 'ERR_BAD_REQUEST', config, null, {
    status,
    statusText: '',
    headers: {},
    config,
    data: corpo,
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('painelService', () => {
  it('consulta GET /estudos/{id}/painel e completa com zero os status que não vieram', async () => {
    apiMock.get.mockResolvedValue({
      data: {
        estudo: { id: 3, titulo: 'Estudo do Sono', estado: 'RECRUTAMENTO' },
        candidatosPorStatus: { CADASTRADO: 2, INCLUIDO: 1 },
        vagas: { ocupadas: 1, limite: 5 },
        visitasPorStatus: { AGENDADA: 3 },
        solicitacoesPendentes: 0,
      },
    })
    const painel = await buscarPainel(3)
    expect(apiMock.get).toHaveBeenCalledWith('/estudos/3/painel')
    expect(painel.candidatosPorStatus).toEqual({ CADASTRADO: 2, ELEGIVEL: 0, INELEGIVEL: 0, INCLUIDO: 1, RETIRADO: 0 })
    expect(painel.visitasPorStatus).toEqual({ AGENDADA: 3, REALIZADA: 0, AUSENTE: 0, CANCELADA: 0 })
    expect(totalCandidatos(painel)).toBe(3)
    expect(totalVisitas(painel)).toBe(3)
    expect(painelVazio(painel)).toBe(false)
  })

  it.each([
    [403, {}, 'Seu perfil não tem permissão para ver o painel deste estudo.'],
    [404, { codigo: 'NAO_ENCONTRADO', mensagem: 'Estudo 9 não encontrado' }, 'Estudo não encontrado.'],
    [404, {}, 'O painel ainda não está disponível no servidor. Avise a equipe do backend.'],
    [500, { mensagem: 'Falha inesperada' }, 'Falha inesperada'],
  ])('traduz o erro %i para a mensagem da tela', async (status, corpo, mensagem) => {
    apiMock.get.mockRejectedValue(erroDaApi(status, corpo))
    await expect(buscarPainel(9)).rejects.toMatchObject({ message: mensagem, status })
  })

  it('sem resposta do servidor, pede para tentar de novo', async () => {
    apiMock.get.mockRejectedValue(new Error('Network Error'))
    await expect(buscarPainel(9)).rejects.toMatchObject({
      message: 'Não foi possível falar com o servidor. Tente novamente.',
      status: null,
    })
  })

  it('painel vazio: nenhum candidato, nenhuma visita e nenhuma solicitação', () => {
    const vazio: PainelEstudo = {
      estudo: { id: 1, titulo: 'X', estado: 'PLANEJAMENTO' },
      candidatosPorStatus: { CADASTRADO: 0, ELEGIVEL: 0, INELEGIVEL: 0, INCLUIDO: 0, RETIRADO: 0 },
      vagas: { ocupadas: 0, limite: 3 },
      visitasPorStatus: { AGENDADA: 0, REALIZADA: 0, AUSENTE: 0, CANCELADA: 0 },
      solicitacoesPendentes: 0,
    }
    expect(painelVazio(vazio)).toBe(true)
    expect(painelVazio({ ...vazio, solicitacoesPendentes: 1 })).toBe(false)
  })
})
