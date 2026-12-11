import { render, screen, userEvent } from '@testing-library/react-native';
import { criarServicoMock } from '../participanteService';
import { VisitasView } from '../VisitasView';

describe('<VisitasView />', () => {
  it('lista as próximas visitas e mostra o histórico ao trocar de aba (RF18)', async () => {
    const user = userEvent.setup();
    await render(<VisitasView servico={criarServicoMock(0)} token="t" />);

    expect(await screen.findByText('Visita 2 · Acompanhamento')).toBeOnTheScreen();
    expect(screen.queryByText('Visita 1 · Inclusão')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('tab', { name: 'Histórico' }));

    expect(await screen.findByText('Visita 1 · Inclusão')).toBeOnTheScreen();
    expect(screen.getByText('Realizada')).toBeOnTheScreen();
    expect(screen.getByText('Ausente')).toBeOnTheScreen();
  });

  it('confirma a presença prevista (RF19)', async () => {
    const user = userEvent.setup();
    await render(<VisitasView servico={criarServicoMock(0)} token="t" />);
    await screen.findByText('Visita 2 · Acompanhamento');

    await user.press(screen.getAllByRole('button', { name: 'Confirmar presença' })[0]);

    expect(await screen.findByText('Presença confirmada')).toBeOnTheScreen();
  });

  it('solicita reagendamento sem preencher justificativa (campo opcional) (RF19)', async () => {
    const user = userEvent.setup();
    await render(<VisitasView servico={criarServicoMock(0)} token="t" />);
    await screen.findByText('Visita 2 · Acompanhamento');

    await user.press(screen.getAllByRole('button', { name: 'Solicitar reagendamento' })[0]);

    expect(await screen.findByLabelText('Justificativa (opcional)')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Enviar solicitação' }));

    expect(await screen.findByText(/Reagendamento solicitado/)).toBeOnTheScreen();
    expect(screen.queryByText(/Justificativa:/)).not.toBeOnTheScreen();
  });

  it('envia e exibe a justificativa opcional quando preenchida no reagendamento', async () => {
    const user = userEvent.setup();
    const servico = criarServicoMock(0);
    const spy = jest.spyOn(servico, 'solicitarReagendamento');
    await render(<VisitasView servico={servico} token="t" />);
    await screen.findByText('Visita 2 · Acompanhamento');

    await user.press(screen.getAllByRole('button', { name: 'Solicitar reagendamento' })[0]);
    await user.type(screen.getByLabelText('Justificativa (opcional)'), 'Tenho consulta médica no mesmo horário');
    await user.press(screen.getByRole('button', { name: 'Enviar solicitação' }));

    expect(spy).toHaveBeenCalledWith('t', 1, 'Tenho consulta médica no mesmo horário');
    expect(await screen.findByText(/Reagendamento solicitado/)).toBeOnTheScreen();
    expect(screen.getByText('Justificativa: Tenho consulta médica no mesmo horário')).toBeOnTheScreen();
  });

  it('pede confirmação antes de abrir o reagendamento quando a presença já foi confirmada', async () => {
    const user = userEvent.setup();
    await render(<VisitasView servico={criarServicoMock(0)} token="t" />);
    await screen.findByText('Visita 2 · Acompanhamento');

    await user.press(screen.getAllByRole('button', { name: 'Confirmar presença' })[0]);
    expect(await screen.findByText('Presença confirmada')).toBeOnTheScreen();

    await user.press(screen.getAllByRole('button', { name: 'Solicitar reagendamento' })[0]);
    expect(
      await screen.findByText(
        'Você já confirmou presença nesta visita, tem certeza que deseja solicitar reagendamento?',
      ),
    ).toBeOnTheScreen();

    // Cancelar mantém a presença confirmada sem solicitar reagendamento
    await user.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByText('Presença confirmada')).toBeOnTheScreen();
    expect(screen.queryByText(/Reagendamento solicitado/)).not.toBeOnTheScreen();

    // Confirmar avança para a justificativa e envia o reagendamento
    await user.press(screen.getAllByRole('button', { name: 'Solicitar reagendamento' })[0]);
    await user.press(await screen.findByRole('button', { name: 'Sim, continuar' }));
    expect(await screen.findByLabelText('Justificativa (opcional)')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Enviar solicitação' }));
    expect(await screen.findByText(/Reagendamento solicitado/)).toBeOnTheScreen();
  });

  it('exibe as solicitações de reagendamento na aba Reagendamentos com status e justificativa', async () => {
    const user = userEvent.setup();
    await render(<VisitasView servico={criarServicoMock(0)} token="t" />);
    await screen.findByText('Visita 2 · Acompanhamento');

    // Antes de enviar qualquer pedido, a aba mostra estado vazio
    await user.press(screen.getByRole('tab', { name: 'Reagendamentos' }));
    expect(await screen.findByText('Nenhuma solicitação de reagendamento enviada.')).toBeOnTheScreen();

    // Volta para Próximas, envia uma solicitação e verifica na aba Reagendamentos
    await user.press(screen.getByRole('tab', { name: 'Próximas' }));
    await user.press(screen.getAllByRole('button', { name: 'Solicitar reagendamento' })[0]);
    await user.type(screen.getByLabelText('Justificativa (opcional)'), 'Viagem de trabalho');
    await user.press(screen.getByRole('button', { name: 'Enviar solicitação' }));
    await screen.findByText(/Reagendamento solicitado/);

    await user.press(screen.getByRole('tab', { name: 'Reagendamentos' }));
    expect(await screen.findByText('Em análise')).toBeOnTheScreen();
    expect(screen.getByText('Visita 2 · Acompanhamento')).toBeOnTheScreen();
    expect(screen.getByText('Justificativa: Viagem de trabalho')).toBeOnTheScreen();
  });

  it('mostra erro e permite tentar novamente quando o carregamento falha', async () => {
    const servico = criarServicoMock(0);
    servico.listarVisitas = jest.fn().mockRejectedValueOnce(new Error('Falha de rede.')).mockResolvedValue([]);
    const user = userEvent.setup();
    await render(<VisitasView servico={servico} token="t" />);

    expect(await screen.findByText('Falha de rede.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Nenhuma visita agendada.')).toBeOnTheScreen();
  });
});
