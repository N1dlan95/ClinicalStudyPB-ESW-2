import { isAxiosError } from 'axios'

// Partes comuns do tratamento de erro dos serviços. Cada feature mantém o seu traduzirErro, com as
// mensagens e as regras próprias.

// Corpo de erro devolvido pela API (Erro no openapi.yaml)
export interface CorpoErroApi {
  codigo?: string
  mensagem?: string
  detalhes?: { campo?: string; mensagem?: string }[]
}

// Erro já traduzido para a tela. Cada serviço estende com o seu nome.
export class ErroServidor extends Error {
  readonly status: number | null
  readonly codigo: string | null

  constructor(mensagem: string, status: number | null, codigo: string | null) {
    super(mensagem)
    this.status = status
    this.codigo = codigo
  }
}

// Erro de formulário: além da mensagem geral, o texto de cada campo recusado
export class ErroComCampos<Campos> extends ErroServidor {
  readonly errosCampos: Campos

  constructor(mensagem: string, status: number | null, codigo: string | null, errosCampos: Campos) {
    super(mensagem, status, codigo)
    this.errosCampos = errosCampos
  }
}

// Status e corpo da resposta. Devolve null quando o erro não veio de uma chamada HTTP.
export function lerErroHttp(erro: unknown): { status: number | null; corpo: CorpoErroApi } | null {
  if (!isAxiosError(erro)) return null
  return { status: erro.response?.status ?? null, corpo: (erro.response?.data ?? {}) as CorpoErroApi }
}

// Primeira mensagem de cada campo do formulário; campoDe traduz o nome do campo na API
export function errosPorCampo<Campo extends string>(
  detalhes: CorpoErroApi['detalhes'],
  campoDe: (campoDaApi: string) => Campo | undefined,
): Partial<Record<Campo, string>> {
  const erros: Partial<Record<Campo, string>> = {}
  for (const { campo, mensagem } of detalhes ?? []) {
    const nome = campo ? campoDe(campo) : undefined
    if (nome && mensagem && !erros[nome]) erros[nome] = mensagem
  }
  return erros
}

// Executa a requisição e devolve o corpo da resposta; o erro sai traduzido pelo serviço
export function criarChamada(traduzir: (erro: unknown) => Error) {
  return async function chamar<T>(requisicao: () => Promise<{ data: T }>): Promise<T> {
    try {
      return (await requisicao()).data
    } catch (erro) {
      throw traduzir(erro)
    }
  }
}
