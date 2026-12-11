import { render, screen, userEvent } from '@testing-library/react-native';
import { PerfilView } from '../PerfilView';
import { VisitasView } from '../VisitasView';
import { criarServico, estudoIncluido, visitas } from '../__fixtures__/participante';

// RF19 e RF20 com as chaves ligadas, para as ações continuarem testadas enquanto estão desligadas no app
jest.mock('../../../config/funcionalidades', () => ({
  FUNCIONALIDADES: { confirmarPresencaEReagendamento: true, solicitarRetirada: true },
}));

const usuario = { id: 4, nome: 'Paula Participante', email: 'participante@clinicalstudypb.test', perfil: 'PARTICIPANTE' as const };
const agendada = visitas.find((v) => v.id === 13)!;

describe('RF19: ações na visita', () => {
  const renderizar = (campos: Parameters<typeof criarServico>[0]) =>
    render(
      <VisitasView
        servico={criarServico({ listarVisitas: jest.fn().mockResolvedValue([agendada]), ...campos })}
        token="jwt"
      />,
    );

  it('confirma a presença', async () => {
    const user = userEvent.setup();
    await renderizar({ confirmarPresenca: jest.fn().mockResolvedValue({ ...agendada, presencaConfirmadaEm: '2026-12-10T10:00:00' }) });

    await user.press(await screen.findByRole('button', { name: 'Confirmar presença' }));
    expect(await screen.findByText('Presença confirmada')).toBeOnTheScreen();
  });

  async function preencher(data: string, motivo: string) {
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Solicitar reagendamento' }));
    if (data) await user.type(screen.getByLabelText('Nova data'), data);
    if (motivo) await user.type(screen.getByLabelText('Motivo do pedido'), motivo);
    await user.press(screen.getByRole('button', { name: 'Enviar pedido' }));
    return user;
  }

  it('pede o reagendamento com a data e o motivo', async () => {
    const solicitar = jest.fn().mockResolvedValue(undefined);
    await renderizar({ solicitarReagendamento: solicitar });

    await preencher('20/01/2027', 'Viagem');

    expect(solicitar).toHaveBeenCalledWith('jwt', agendada.id, { dataSugerida: '2027-01-20', motivo: 'Viagem' });
    expect(await screen.findByText(/Reagendamento solicitado/)).toBeOnTheScreen();
  });

  it.each([
    ['31/02/2027', 'Viagem', 'Informe a data no formato DD/MM/AAAA.'],
    ['20/01/2027', '', 'Informe o motivo do pedido.'],
  ])('não envia com data "%s" e motivo "%s"', async (data, motivo, aviso) => {
    const solicitar = jest.fn();
    await renderizar({ solicitarReagendamento: solicitar });

    const user = await preencher(data, motivo);

    expect(screen.getByText(aviso)).toBeOnTheScreen();
    expect(solicitar).not.toHaveBeenCalled();
    await user.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByLabelText('Nova data')).not.toBeOnTheScreen();
  });

  it('mostra o erro quando a ação falha', async () => {
    const user = userEvent.setup();
    await renderizar({ confirmarPresenca: jest.fn().mockRejectedValue(new Error('Sem conexão')) });

    await user.press(await screen.findByRole('button', { name: 'Confirmar presença' }));
    expect(await screen.findByText('Sem conexão')).toBeOnTheScreen();
  });

  it('pede confirmação em pop-up antes de reagendar quando a presença já foi confirmada', async () => {
    const user = userEvent.setup();
    await renderizar({
      listarVisitas: jest.fn().mockResolvedValue([{ ...agendada, presencaConfirmadaEm: '2026-12-10T10:00:00' }]),
    });

    await user.press(await screen.findByRole('button', { name: 'Solicitar reagendamento' }));
    expect(
      await screen.findByText(
        'Você já confirmou presença nesta visita, tem certeza que deseja solicitar reagendamento?',
      ),
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByLabelText('Nova data')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Solicitar reagendamento' }));
    await user.press(await screen.findByRole('button', { name: 'Sim, continuar' }));
    expect(await screen.findByLabelText('Nova data')).toBeOnTheScreen();
  });

  it('exibe a seção Solicitações de reagendamento com status, data sugerida e motivo', async () => {
    await renderizar({
      listarSolicitacoesReagendamento: jest.fn().mockResolvedValue([
        {
          id: 99,
          status: 'PENDENTE',
          estudoTitulo: 'Estudo de Controle Glicêmico',
          visitaId: 13,
          visitaNome: 'Retorno de 30 dias',
          dataHoraVisita: '2026-12-30T09:00:00',
          dataSugerida: '2027-01-20',
          motivo: 'Viagem de trabalho',
          criadaEm: '2026-12-11T09:00:00',
          decididaEm: null,
          justificativa: null,
        },
      ]),
    });

    expect(await screen.findByText('Solicitações de reagendamento')).toBeOnTheScreen();
    expect(screen.getByText('Em análise')).toBeOnTheScreen();
    expect(screen.getByText('Nova data sugerida: 20/01/2027')).toBeOnTheScreen();
    expect(screen.getByText('Motivo: Viagem de trabalho')).toBeOnTheScreen();
  });
});

describe('RF20: pedido de retirada', () => {
  const renderizar = (solicitarRetirada: jest.Mock) =>
    render(
      <PerfilView servico={criarServico({ solicitarRetirada })} token="jwt" usuario={usuario} onSair={jest.fn()} />,
    );

  async function abrirConfirmacao() {
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Solicitar retirada do estudo' }));
    return user;
  }

  it('envia o pedido com motivo depois da confirmação', async () => {
    const solicitar = jest.fn().mockResolvedValue(undefined);
    await renderizar(solicitar);

    const user = await abrirConfirmacao();
    await user.type(screen.getByLabelText('Motivo da retirada'), 'Indisponibilidade de agenda');
    await user.press(screen.getByRole('button', { name: 'Confirmar retirada' }));

    expect(solicitar).toHaveBeenCalledWith('jwt', estudoIncluido.id, { motivo: 'Indisponibilidade de agenda' });
    expect(await screen.findByText('Solicitação de retirada enviada à coordenação.')).toBeOnTheScreen();
  });

  it('cancelar não envia nada', async () => {
    const solicitar = jest.fn();
    await renderizar(solicitar);

    const user = await abrirConfirmacao();
    await user.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(solicitar).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Solicitar retirada do estudo' })).toBeOnTheScreen();
  });

  it('mostra o erro quando o envio falha', async () => {
    await renderizar(jest.fn().mockRejectedValue(new Error('Falha no envio')));

    const user = await abrirConfirmacao();
    await user.type(screen.getByLabelText('Motivo da retirada'), 'Motivo');
    await user.press(screen.getByRole('button', { name: 'Confirmar retirada' }));

    expect(await screen.findByText('Falha no envio')).toBeOnTheScreen();
  });
});
