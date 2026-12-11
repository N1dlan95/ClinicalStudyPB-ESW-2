import type * as Armazenamento from '../sessionStorage';

const sessao = { token: 'jwt' } as unknown as Parameters<typeof Armazenamento.salvarSessao>[0];

const mockCofre = {
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
};
jest.mock('expo-secure-store', () => mockCofre);

// O módulo escolhe o armazenamento ao ser carregado, então cada plataforma carrega de novo
function carregar(plataforma: 'android' | 'web'): typeof Armazenamento {
  let modulo!: typeof Armazenamento;
  jest.isolateModules(() => {
    const { Platform } = require('react-native');
    Platform.OS = plataforma;
    modulo = require('../sessionStorage');
  });
  return modulo;
}

beforeEach(() => jest.clearAllMocks());

describe('sessionStorage', () => {
  it('no aparelho, guarda, lê e apaga no cofre seguro', async () => {
    const armazenamento = carregar('android');
    mockCofre.getItemAsync.mockResolvedValue(JSON.stringify(sessao));

    await armazenamento.salvarSessao(sessao);
    await expect(armazenamento.carregarSessao()).resolves.toEqual(sessao);
    await armazenamento.apagarSessao();

    expect(mockCofre.setItemAsync).toHaveBeenCalledWith('clinicalstudypb.sessao', JSON.stringify(sessao));
    expect(mockCofre.deleteItemAsync).toHaveBeenCalledWith('clinicalstudypb.sessao');
  });

  it('na web, a sessão fica só em memória', async () => {
    const armazenamento = carregar('web');

    await armazenamento.salvarSessao(sessao);
    await expect(armazenamento.carregarSessao()).resolves.toEqual(sessao);
    await armazenamento.apagarSessao();
    await expect(armazenamento.carregarSessao()).resolves.toBeNull();

    expect(mockCofre.setItemAsync).not.toHaveBeenCalled();
  });
});
