import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

const CHAVE = 'clinicalstudypb.sessao'
let enviado: InternalAxiosRequestConfig | undefined
const assign = vi.fn()

const sucesso: AxiosAdapter = async (config) => {
  enviado = config
  return { data: {}, status: 200, statusText: 'OK', headers: {}, config }
}

const naoAutorizado: AxiosAdapter = async (config) => {
  throw new AxiosError('401', 'ERR', config, null, {
    data: {},
    status: 401,
    statusText: '',
    headers: new AxiosHeaders(),
    config,
  })
}

beforeEach(() => {
  localStorage.clear()
  enviado = undefined
  assign.mockReset()
  vi.stubGlobal('location', { assign })
})

afterEach(() => vi.unstubAllGlobals())

describe('api', () => {
  it('envia o token da sessão salva', async () => {
    localStorage.setItem(CHAVE, JSON.stringify({ token: 'jwt' }))

    await api.get('/estudos', { adapter: sucesso })

    expect(enviado?.headers.Authorization).toBe('Bearer jwt')
  })

  it('sessão corrompida segue sem token', async () => {
    localStorage.setItem(CHAVE, '{')

    await api.get('/estudos', { adapter: sucesso })

    expect(enviado?.headers.Authorization).toBeUndefined()
  })

  it('401 apaga a sessão e volta para o login', async () => {
    localStorage.setItem(CHAVE, JSON.stringify({ token: 'vencido' }))

    await expect(api.get('/estudos', { adapter: naoAutorizado })).rejects.toThrow()

    expect(localStorage.getItem(CHAVE)).toBeNull()
    expect(assign).toHaveBeenCalledWith('/login')
  })

  it('401 do próprio login não redireciona', async () => {
    await expect(api.post('/auth/login', {}, { adapter: naoAutorizado })).rejects.toThrow()

    expect(assign).not.toHaveBeenCalled()
  })
})
