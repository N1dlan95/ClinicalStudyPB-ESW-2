import { ServicoError, criarServicoMock, participanteService } from '../participanteService';

// Ações do RF19 e do RF20 na API real e o modo simulado
jest.mock('../../../config/env', () => ({ API_URL: 'http://api.teste', USE_MOCK_API: false }));

const fetchMock = jest.fn();
globalThis.fetch = fetchMock as unknown as typeof fetch;

beforeEach(() => fetchMock.mockReset());

describe('participanteService (ações na API real)', () => {
  it.each([
    ['confirmarPresenca', '/api/participantes/me/visitas/5/confirmacao'],
    ['solicitarReagendamento', '/api/participantes/me/visitas/5/reagendamento'],
    ['solicitarRetirada', '/api/participantes/me/estudos/5/retirada'],
  ] as const)('%s envia POST para %s e devolve o corpo', async (metodo, caminho) => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 5 }) });

    await expect(participanteService[metodo]('jwt', 5)).resolves.toEqual({ id: 5 });
    expect(fetchMock).toHaveBeenCalledWith(`http://api.teste${caminho}`, expect.objectContaining({ method: 'POST' }));
  });

  it('falha de rede vira mensagem de conexão', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    await expect(participanteService.listarEstudos('jwt')).rejects.toThrow('Não foi possível conectar ao servidor');
  });
});

describe('participanteService (modo simulado)', () => {
  it('lista os estudos e as visitas fictícias', async () => {
    const servico = criarServicoMock(0);

    await expect(servico.listarEstudos('t')).resolves.toHaveLength(2);
    await expect(servico.listarVisitas('t')).resolves.toHaveLength(4);
  });

  it('confirmar presença e pedir reagendamento se excluem', async () => {
    const servico = criarServicoMock(0);

    await expect(servico.confirmarPresenca('t', 3)).resolves.toMatchObject({
      presencaConfirmada: true,
      reagendamentoSolicitado: false,
    });
    await expect(servico.solicitarReagendamento('t', 3)).resolves.toMatchObject({
      presencaConfirmada: false,
      reagendamentoSolicitado: true,
    });
  });

  it('marca o pedido de retirada no estudo', async () => {
    await expect(criarServicoMock(0).solicitarRetirada('t', 1)).resolves.toMatchObject({ retiradaSolicitada: true });
  });

  it('recusa visita e estudo que não existem', async () => {
    const servico = criarServicoMock(0);

    await expect(servico.confirmarPresenca('t', 999)).rejects.toBeInstanceOf(ServicoError);
    await expect(servico.solicitarRetirada('t', 999)).rejects.toBeInstanceOf(ServicoError);
  });
});
