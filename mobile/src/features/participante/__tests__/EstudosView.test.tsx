import { render, screen, userEvent } from '@testing-library/react-native';
import { EstudosView } from '../EstudosView';
import { criarServico, estudoIncluido } from '../__fixtures__/participante';

describe('<EstudosView />', () => {
  it('lista os estudos com responsável, participação e próxima visita (RF17)', async () => {
    const servico = criarServico();
    await render(<EstudosView servico={servico} token="jwt" nomeUsuario="Paula" onVerVisitas={jest.fn()} />);

    expect(await screen.findByText('Estudo de Controle Glicêmico')).toBeOnTheScreen();
    expect(screen.getByText('Olá, Paula')).toBeOnTheScreen();
    expect(screen.getByText('Responsável: Ana Pesquisadora')).toBeOnTheScreen();
    expect(screen.getByText('Participando')).toBeOnTheScreen();
    expect(screen.getByText('Desde 20/11/2026')).toBeOnTheScreen();
    expect(screen.getByText('30/12/2026 · 09:00 · Retorno de 30 dias')).toBeOnTheScreen();
    expect(servico.listarEstudos).toHaveBeenCalledWith('jwt');
    expect(servico.listarVisitas).not.toHaveBeenCalled();
  });

  it('mostra a participação retirada sem próxima visita', async () => {
    await render(<EstudosView servico={criarServico()} token="jwt" nomeUsuario="Paula" onVerVisitas={jest.fn()} />);

    expect(await screen.findByText('Estudo de Hipertensão')).toBeOnTheScreen();
    expect(screen.getByText('Retirado')).toBeOnTheScreen();
    expect(screen.getByText('Retirado em 02/03/2026')).toBeOnTheScreen();
    expect(screen.getByText('Estudo: Encerrado')).toBeOnTheScreen();
    expect(screen.getAllByText('Próxima visita')).toHaveLength(1);
  });

  it('abre as visitas pelo cartão do estudo', async () => {
    const onVerVisitas = jest.fn();
    const servico = criarServico({ listarEstudos: jest.fn().mockResolvedValue([estudoIncluido]) });
    const user = userEvent.setup();
    await render(<EstudosView servico={servico} token="jwt" nomeUsuario="Paula" onVerVisitas={onVerVisitas} />);

    await user.press(await screen.findByText('Ver visitas'));
    expect(onVerVisitas).toHaveBeenCalled();
  });

  it('mostra a mensagem de lista vazia', async () => {
    const servico = criarServico({ listarEstudos: jest.fn().mockResolvedValue([]) });
    await render(<EstudosView servico={servico} token="jwt" nomeUsuario="Paula" onVerVisitas={jest.fn()} />);

    expect(await screen.findByText('Você ainda não participa de nenhum estudo.')).toBeOnTheScreen();
  });

  it('mostra o erro e tenta de novo', async () => {
    const servico = criarServico({
      listarEstudos: jest.fn().mockRejectedValueOnce(new Error('Falha de rede.')).mockResolvedValue([estudoIncluido]),
    });
    const user = userEvent.setup();
    await render(<EstudosView servico={servico} token="jwt" nomeUsuario="Paula" onVerVisitas={jest.fn()} />);

    expect(await screen.findByText('Falha de rede.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Estudo de Controle Glicêmico')).toBeOnTheScreen();
  });

  it('exibe aviso de consequências, exige motivo obrigatório, confirma e mostra sucesso ao solicitar retirada (RF20)', async () => {
    const solicitarRetirada = jest.fn().mockResolvedValue(undefined);
    const servico = criarServico({
      listarEstudos: jest.fn().mockResolvedValue([estudoIncluido]),
      solicitarRetirada,
    });
    const user = userEvent.setup();
    await render(<EstudosView servico={servico} token="jwt" nomeUsuario="Paula" onVerVisitas={jest.fn()} />);

    await user.press(await screen.findByRole('button', { name: 'Solicitar retirada' }));
    expect(await screen.findByText(/visitas futuras agendadas serão canceladas/i)).toBeOnTheScreen();

    // Tenta avançar sem motivo
    await user.press(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('Informe o motivo da retirada.')).toBeOnTheScreen();
    expect(solicitarRetirada).not.toHaveBeenCalled();

    // Preenche motivo e confirma no diálogo
    await user.type(screen.getByLabelText('Motivo da retirada'), 'Mudança de cidade');
    await user.press(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByText('Confirmar solicitação de retirada')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Confirmar retirada' }));
    expect(solicitarRetirada).toHaveBeenCalledWith('jwt', estudoIncluido.id, { motivo: 'Mudança de cidade' });
    expect(await screen.findByText('Solicitação de retirada enviada à coordenação.')).toBeOnTheScreen();
  });

  it.each([
    ['Já existe um pedido de retirada deste estudo aguardando a decisão do coordenador'],
    ['Você não está incluído neste estudo.'],
  ])('trata erro de retirada devolvido pela API: "%s"', async (mensagemErro) => {
    const solicitarRetirada = jest.fn().mockRejectedValue(new Error(mensagemErro));
    const servico = criarServico({
      listarEstudos: jest.fn().mockResolvedValue([estudoIncluido]),
      solicitarRetirada,
    });
    const user = userEvent.setup();
    await render(<EstudosView servico={servico} token="jwt" nomeUsuario="Paula" onVerVisitas={jest.fn()} />);

    await user.press(await screen.findByRole('button', { name: 'Solicitar retirada' }));
    await user.type(await screen.findByLabelText('Motivo da retirada'), 'Motivo pessoal');
    await user.press(screen.getByRole('button', { name: 'Continuar' }));
    await user.press(await screen.findByRole('button', { name: 'Confirmar retirada' }));

    expect(await screen.findByText(mensagemErro)).toBeOnTheScreen();
  });
});
