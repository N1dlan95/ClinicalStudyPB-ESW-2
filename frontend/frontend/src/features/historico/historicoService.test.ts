import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import { buscarHistorico, registrarRetirada } from './historicoService'

vi.mock('../../services/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }))

const apiMock = vi.mocked(api, true)

function erroHttp(status: number, corpo: object = {}) {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('falhou', 'ERR', config, null, {
    status,
    statusText: '',
    headers: {},
    config,
    data: corpo,
  })
}

beforeEach(() => vi.resetAllMocks())

describe('historicoService', () => {
  it('busca o histórico do participante (RF15)', async () => {
    apiMock.get.mockResolvedValue({ data: { visitas: [] } })

    await expect(buscarHistorico(7)).resolves.toEqual({ visitas: [] })
    expect(apiMock.get).toHaveBeenCalledWith('/candidatos/7/historico')
  })

  it('traduz o erro da consulta', async () => {
    apiMock.get.mockRejectedValue(erroHttp(403))

    await expect(buscarHistorico(7)).rejects.toMatchObject({ status: 403 })
  })

  it('registra a retirada com o motivo (RF16)', async () => {
    apiMock.post.mockResolvedValue({ data: { visitasCanceladas: 1 } })

    await expect(registrarRetirada(7, 'Mudança')).resolves.toEqual({ visitasCanceladas: 1 })
    expect(apiMock.post).toHaveBeenCalledWith('/candidatos/7/retirada', { motivo: 'Mudança' })
  })

  it.each([
    [409, { codigo: 'PARTICIPANTE_JA_RETIRADO' }, /Outra pessoa da equipe/],
    [409, { codigo: 'PARTICIPANTE_NAO_INCLUIDO' }, /quem está incluído/],
    [400, {}, /Informe o motivo/],
    [409, { codigo: 'OUTRA_REGRA', mensagem: 'Regra do estudo' }, /Regra do estudo/],
  ])('retirada recusada com %i %o mostra a mensagem certa', async (status, corpo, mensagem) => {
    apiMock.post.mockRejectedValue(erroHttp(status, corpo))

    await expect(registrarRetirada(7, 'x')).rejects.toThrow(mensagem)
  })
})
