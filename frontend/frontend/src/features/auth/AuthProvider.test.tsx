import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from './AuthProvider'
import { sairDaApi } from './authService'
import { useAuth } from './useAuth'

vi.mock('./authService', () => ({ sairDaApi: vi.fn() }))

const CHAVE = 'clinicalstudypb.sessao'
const sessao = { token: 'jwt', usuario: { id: 1, nome: 'Ana', email: 'a@x.test', perfil: 'COORDENADOR' as const } }

function Tela() {
  const { usuario, entrar, sair } = useAuth()
  return (
    <>
      <p>{usuario?.nome ?? 'sem sessão'}</p>
      <button onClick={() => entrar(sessao)}>entrar</button>
      <button onClick={sair}>sair</button>
    </>
  )
}

const renderizar = () =>
  render(
    <AuthProvider>
      <Tela />
    </AuthProvider>,
  )

beforeEach(() => {
  localStorage.clear()
  vi.resetAllMocks()
})

describe('AuthProvider (RF02)', () => {
  it('guarda a sessão ao entrar e encerra no servidor ao sair', async () => {
    const user = userEvent.setup()
    renderizar()

    await user.click(screen.getByRole('button', { name: 'entrar' }))
    expect(screen.getByText('Ana')).toBeInTheDocument()
    expect(localStorage.getItem(CHAVE)).toContain('jwt')

    await user.click(screen.getByRole('button', { name: 'sair' }))
    expect(screen.getByText('sem sessão')).toBeInTheDocument()
    expect(localStorage.getItem(CHAVE)).toBeNull()
    expect(sairDaApi).toHaveBeenCalledWith('jwt')
  })

  it('recupera a sessão salva ao recarregar', () => {
    localStorage.setItem(CHAVE, JSON.stringify(sessao))
    renderizar()

    expect(screen.getByText('Ana')).toBeInTheDocument()
  })

  it('sessão salva inválida é ignorada', () => {
    localStorage.setItem(CHAVE, '{')
    renderizar()

    expect(screen.getByText('sem sessão')).toBeInTheDocument()
  })

  it('useAuth fora do provider avisa o erro de montagem', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => render(<Tela />)).toThrow('dentro de <AuthProvider>')
  })
})
