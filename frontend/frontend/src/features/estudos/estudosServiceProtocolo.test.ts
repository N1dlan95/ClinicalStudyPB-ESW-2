import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import {
  alterarEstadoEstudo,
  atualizarCriterio,
  atualizarVisitaPrevista,
  criarCriterio,
  criarVisitaPrevista,
  excluirVisitaPrevista,
  listarCriterios,
  listarVisitasPrevistas,
  removerCriterio,
} from './estudosService'

// Estado do estudo (RF07), critérios (RF05) e visitas previstas (RF06)
vi.mock('../../services/api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const apiMock = vi.mocked(api, true)

function erroHttp(status: number, corpo: object) {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('falhou', 'ERR', config, null, {
    status,
    statusText: '',
    headers: {},
    config,
    data: corpo,
  })
}

const criterio = { tipo: 'INCLUSAO' } as unknown as Parameters<typeof criarCriterio>[1]
const visita = { ordem: 1 } as unknown as Parameters<typeof criarVisitaPrevista>[1]

beforeEach(() => {
  vi.resetAllMocks()
  for (const metodo of [apiMock.get, apiMock.post, apiMock.put, apiMock.patch, apiMock.delete]) {
    metodo.mockResolvedValue({ data: {} })
  }
})

describe('estudosService (estado e protocolo)', () => {
  it('altera o estado do estudo', async () => {
    await alterarEstadoEstudo(1, 'RECRUTAMENTO')

    expect(apiMock.patch).toHaveBeenCalledWith('/estudos/1/estado', { estado: 'RECRUTAMENTO' })
  })

  it('lista, cria, altera e remove critérios', async () => {
    await listarCriterios(1)
    await criarCriterio(1, criterio)
    await atualizarCriterio(1, 2, criterio)
    await removerCriterio(1, 2)

    expect(apiMock.get).toHaveBeenCalledWith('/estudos/1/criterios')
    expect(apiMock.post).toHaveBeenCalledWith('/estudos/1/criterios', criterio)
    expect(apiMock.put).toHaveBeenCalledWith('/estudos/1/criterios/2', criterio)
    expect(apiMock.delete).toHaveBeenCalledWith('/estudos/1/criterios/2')
  })

  it('lista, cria, altera e exclui visitas previstas', async () => {
    await listarVisitasPrevistas(1)
    await criarVisitaPrevista(1, visita)
    await atualizarVisitaPrevista(1, 3, visita)
    await excluirVisitaPrevista(1, 3)

    expect(apiMock.get).toHaveBeenCalledWith('/estudos/1/visitas-previstas')
    expect(apiMock.post).toHaveBeenCalledWith('/estudos/1/visitas-previstas', visita)
    expect(apiMock.put).toHaveBeenCalledWith('/estudos/1/visitas-previstas/3', visita)
    expect(apiMock.delete).toHaveBeenCalledWith('/estudos/1/visitas-previstas/3')
  })

  it('remoção recusada chega traduzida', async () => {
    apiMock.delete.mockRejectedValue(erroHttp(409, { mensagem: 'Há agendamentos' }))

    await expect(removerCriterio(1, 2)).rejects.toThrow('Há agendamentos')
    await expect(excluirVisitaPrevista(1, 3)).rejects.toThrow('Há agendamentos')
  })
})
