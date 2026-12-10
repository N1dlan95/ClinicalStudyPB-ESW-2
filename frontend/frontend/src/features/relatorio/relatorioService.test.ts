import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import { buscarRelatorio, calcularTaxaComparecimento, ErroRelatorioApi, traduzirErro } from './relatorioService'
import type { RelatorioEstudo } from './tipos'

vi.mock('../../services/api', () => ({
  api: { get: vi.fn() },
}))

const apiMock = vi.mocked(api, true)

const RELATORIO: RelatorioEstudo = {
  estudo: { id: 3, titulo: 'Estudo de exemplo', estado: 'EXECUCAO', limiteParticipantes: 20 },
  geradoEm: '2026-12-07T10:30:00',
  recrutamento: { cadastrados: 8, elegiveis: 2, inelegiveis: 1, incluidos: 4, retirados: 1 },
  visitas: { agendadas: 2, realizadas: 3, ausentes: 1, canceladas: 0 },
  taxaComparecimento: 0.75,
  retiradas: [{ candidatoId: 9, nome: 'Maria Souza', registradaEm: '2026-11-30T14:00:00', motivo: 'Mudou de cidade' }],
}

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

describe('calcularTaxaComparecimento', () => {
  it('divide as realizadas pelas realizadas mais ausentes', () => {
    expect(calcularTaxaComparecimento(3, 1)).toBe(0.75)
    expect(calcularTaxaComparecimento(0, 4)).toBe(0)
  })

  it('devolve nulo quando não há visita concluída', () => {
    expect(calcularTaxaComparecimento(0, 0)).toBeNull()
  })
})

describe('buscarRelatorio', () => {
  it('chama GET /estudos/{id}/relatorio e devolve o relatório', async () => {
    apiMock.get.mockResolvedValueOnce({ data: RELATORIO })

    await expect(buscarRelatorio(3)).resolves.toEqual(RELATORIO)
    expect(apiMock.get).toHaveBeenCalledWith('/estudos/3/relatorio')
  })

  it('calcula a taxa de comparecimento quando a API não manda', async () => {
    apiMock.get.mockResolvedValueOnce({ data: { ...RELATORIO, taxaComparecimento: null } })

    const relatorio = await buscarRelatorio(3)
    expect(relatorio.taxaComparecimento).toBe(0.75)
  })

  it('usa lista vazia quando a API não manda as retiradas', async () => {
    const { retiradas: _ignorada, ...semRetiradas } = RELATORIO
    apiMock.get.mockResolvedValueOnce({ data: semRetiradas })

    const relatorio = await buscarRelatorio(3)
    expect(relatorio.retiradas).toEqual([])
  })

  it('traduz o 404 em "Estudo não encontrado."', async () => {
    apiMock.get.mockRejectedValueOnce(erroDaApi(404, { codigo: 'NAO_ENCONTRADO', mensagem: 'Not found' }))

    const erro = await buscarRelatorio(99).catch((e: unknown) => e)
    expect(erro).toBeInstanceOf(ErroRelatorioApi)
    expect(erro).toMatchObject({ message: 'Estudo não encontrado.', status: 404, codigo: 'NAO_ENCONTRADO' })
  })

  it('traduz o 403 em mensagem de permissão', async () => {
    apiMock.get.mockRejectedValueOnce(erroDaApi(403, {}))

    await expect(buscarRelatorio(3)).rejects.toMatchObject({
      message: 'Seu perfil não tem permissão para ver o relatório deste estudo.',
      status: 403,
    })
  })
})

describe('traduzirErro', () => {
  it('usa a mensagem da API nos demais status', () => {
    const erro = traduzirErro(erroDaApi(500, { mensagem: 'Falha ao gerar o relatório' }))
    expect(erro.message).toBe('Falha ao gerar o relatório')
    expect(erro.status).toBe(500)
  })

  it('usa mensagem genérica quando não há resposta do servidor', () => {
    const erro = traduzirErro(new Error('Network Error'))
    expect(erro.message).toBe('Não foi possível falar com o servidor. Tente novamente.')
    expect(erro.status).toBeNull()
  })

  it('devolve o mesmo erro se ele já foi traduzido', () => {
    const original = new ErroRelatorioApi('Já traduzido', 404, null)
    expect(traduzirErro(original)).toBe(original)
  })
})
