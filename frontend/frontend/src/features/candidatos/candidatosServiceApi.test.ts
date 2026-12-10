import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../services/api'
import {
  ErroCandidatoApi,
  atualizarCandidato,
  buscarCandidato,
  consultarAvaliacao,
  contarIncluidos,
  criarCandidato,
  incluirCandidato,
  registrarAvaliacao,
  registrarConsentimento,
  traduzirErro,
} from './candidatosService'

vi.mock('../../services/api', () => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))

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

const entrada = { nome: 'Ana' } as unknown as Parameters<typeof criarCandidato>[1]

beforeEach(() => {
  vi.resetAllMocks()
  apiMock.get.mockResolvedValue({ data: { id: 2, content: [{ id: 2 }] } })
  apiMock.post.mockResolvedValue({ data: { id: 2 } })
  apiMock.put.mockResolvedValue({ data: { id: 2 } })
})

describe('candidatosService (rotas)', () => {
  it('cadastra, busca e atualiza o candidato', async () => {
    await criarCandidato(1, entrada)
    await buscarCandidato(1, 2)
    await atualizarCandidato(1, 2, entrada)

    expect(apiMock.post).toHaveBeenCalledWith('/estudos/1/candidatos', entrada)
    expect(apiMock.get).toHaveBeenCalledWith('/estudos/1/candidatos/2')
    expect(apiMock.put).toHaveBeenCalledWith('/estudos/1/candidatos/2', entrada)
  })

  it('registra o consentimento e relê o candidato (RF10)', async () => {
    await expect(registrarConsentimento(1, 2)).resolves.toMatchObject({ id: 2 })

    expect(apiMock.post).toHaveBeenCalledWith('/candidatos/2/consentimento')
    expect(apiMock.get).toHaveBeenCalledWith('/estudos/1/candidatos/2')
  })

  it('conta os incluídos e inclui o candidato (RF11)', async () => {
    await expect(contarIncluidos(1)).resolves.toBe(1)
    await incluirCandidato(2)

    expect(apiMock.post).toHaveBeenCalledWith('/candidatos/2/inclusao')
  })

  it('consulta e registra a avaliação (RF09)', async () => {
    const avaliacao = { respostas: [] } as unknown as Parameters<typeof registrarAvaliacao>[1]
    await consultarAvaliacao(2)
    await registrarAvaliacao(2, avaliacao)

    expect(apiMock.get).toHaveBeenCalledWith('/candidatos/2/avaliacao')
    expect(apiMock.put).toHaveBeenCalledWith('/candidatos/2/avaliacao', avaliacao)
  })

  it('erro da API chega traduzido na tela', async () => {
    apiMock.post.mockRejectedValue(erroHttp(409, { codigo: 'VAGAS_ESGOTADAS', mensagem: 'Sem vagas' }))

    await expect(incluirCandidato(2)).rejects.toMatchObject({ message: 'Sem vagas', codigo: 'VAGAS_ESGOTADAS' })
  })
})

describe('candidatosService (tradução de erros)', () => {
  it('devolve o mesmo erro quando já está traduzido', () => {
    const erro = new ErroCandidatoApi('x', 400, null, {})
    expect(traduzirErro(erro)).toBe(erro)
  })

  it('erro fora do HTTP vira mensagem de servidor', () => {
    expect(traduzirErro(new Error('boom')).message).toMatch('Não foi possível falar com o servidor')
  })

  it('400 leva as mensagens para os campos conhecidos', () => {
    const erro = traduzirErro(
      erroHttp(400, { detalhes: [{ campo: 'nome', mensagem: 'Obrigatório' }, { campo: 'outro', mensagem: 'x' }] }),
    )

    expect(erro.message).toBe('Revise os dados informados.')
    expect(erro.errosCampos).toEqual({ nome: 'Obrigatório' })
  })

  it('e-mail repetido aparece no campo de e-mail', () => {
    expect(traduzirErro(erroHttp(409, { codigo: 'EMAIL_DUPLICADO' })).errosCampos.email).toMatch('já está cadastrado')
  })

  it.each([
    [403, /não tem permissão/],
    [404, /não encontrado/],
    [409, /regra do estudo/],
    [500, /falar com o servidor/],
  ])('status %i sem mensagem usa o texto padrão', (status, mensagem) => {
    expect(traduzirErro(erroHttp(status)).message).toMatch(mensagem)
  })
})
