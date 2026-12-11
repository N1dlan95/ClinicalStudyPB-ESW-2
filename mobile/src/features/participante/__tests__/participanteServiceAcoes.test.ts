import { ServicoError, criarServicoMock, participanteService } from '../participanteService';

// Ações do RF19 e do RF20 na API real e o modo simulado
jest.mock('../../../config/env', () => ({ API_URL: 'http://api.teste', USE_MOCK_API: false }));

const fetchMock = jest.fn();
globalThis.fetch = fetchMock as unknown as typeof fetch;

beforeEach(() => fetchMock.mockReset());

describe('participanteService (ações na API real)', () => {
  it('confirmarPresenca envia POST para /confirmacao e devolve o corpo', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 5 }) });

    await expect(participanteService.confirmarPresenca('jwt', 5)).resolves.toEqual({ id: 5 });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.teste/api/participantes/me/visitas/5/confirmacao',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('solicitarRetirada envia POST com motivo para /retirada', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 201, json: async () => ({ id: 10 }) });

    await participanteService.solicitarRetirada('jwt', 5, { motivo: 'Mudança de cidade' });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.teste/api/participantes/me/estudos/5/retirada',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ motivo: 'Mudança de cidade' }) }),
    );
  });

  it('o pedido de reagendamento leva a data e o motivo', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 201, json: async () => ({ id: 9 }) });
    const pedido = { dataSugerida: '2027-01-20', motivo: 'Viagem' };

    await participanteService.solicitarReagendamento('jwt', 5, pedido);

    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.teste/api/participantes/me/visitas/5/reagendamento',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(pedido) }),
    );
  });

  it('marca as visitas que têm pedido de reagendamento pendente', async () => {
    fetchMock.mockImplementation(async (url: string) => ({
      ok: true,
      status: 200,
      json: async () =>
        url.endsWith('/solicitacoes')
          ? [
              { tipo: 'REAGENDAMENTO', status: 'PENDENTE', visita: { id: 1 } },
              { tipo: 'REAGENDAMENTO', status: 'RECUSADA', visita: { id: 2 } },
            ]
          : [{ id: 1 }, { id: 2 }],
    }));

    await expect(participanteService.listarVisitas('jwt')).resolves.toEqual([
      { id: 1, reagendamentoSolicitado: true },
      { id: 2, reagendamentoSolicitado: false },
    ]);
  });

  it.each([
    [{ mensagem: 'A visita já passou' }, 'A visita já passou'],
    [{ mensagem: 'geral', detalhes: [{ mensagem: 'Escolha outra data' }] }, 'Escolha outra data'],
    [{}, 'Não foi possível concluir a operação'],
  ])('regra recusada %o mostra o texto da API', async (corpo, mensagem) => {
    fetchMock.mockResolvedValue({ ok: false, status: 409, json: async () => corpo });

    await expect(participanteService.confirmarPresenca('jwt', 5)).rejects.toThrow(mensagem);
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

  it('confirma a presença e registra o pedido de reagendamento', async () => {
    const servico = criarServicoMock(0);

    await expect(servico.confirmarPresenca('t', 3)).resolves.toHaveProperty('presencaConfirmadaEm');
    await servico.solicitarReagendamento('t', 3, { dataSugerida: '2027-01-20', motivo: 'x' });
    await expect(servico.listarVisitas('t')).resolves.toContainEqual(
      expect.objectContaining({ id: 3, reagendamentoSolicitado: true }),
    );
  });

  it('marca o pedido de retirada no estudo e recusa pedido duplicado ou não incluído', async () => {
    const servico = criarServicoMock(0);
    await servico.solicitarRetirada('t', 1, { motivo: 'Motivo pessoal' });
    await expect(servico.listarEstudos('t')).resolves.toContainEqual(
      expect.objectContaining({ id: 1, retiradaSolicitada: true }),
    );

    // Pedido já pendente
    await expect(servico.solicitarRetirada('t', 1, { motivo: 'Outro' })).rejects.toThrow(
      'Já existe um pedido de retirada deste estudo aguardando a decisão do coordenador.',
    );

    // Estudo em que não está incluído (id 2 está RETIRADO)
    await expect(servico.solicitarRetirada('t', 2, { motivo: 'Outro' })).rejects.toThrow(
      'Você não está incluído neste estudo.',
    );
  });

  it('recusa visita e estudo que não existem', async () => {
    const servico = criarServicoMock(0);

    await expect(servico.confirmarPresenca('t', 999)).rejects.toBeInstanceOf(ServicoError);
    await expect(servico.solicitarRetirada('t', 999, { motivo: 'x' })).rejects.toBeInstanceOf(ServicoError);
  });
});
