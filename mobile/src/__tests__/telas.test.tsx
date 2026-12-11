import { render, screen } from '@testing-library/react-native';
import AppLayout from '../app/(app)/_layout';
import EstudosScreen from '../app/(app)/index';
import PerfilScreen from '../app/(app)/perfil';
import VisitasScreen from '../app/(app)/visitas';
import RootLayout from '../app/_layout';
import LoginScreen from '../app/login';
import { useAuth } from '../features/auth/AuthContext';

// Telas das rotas (RF02/RF03): o que cada uma mostra com e sem sessão. Os testes ficam fora de src/app
// porque o Expo Router trata todo arquivo daquela pasta como rota.
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  const Tabs = ({ children }: { children: unknown }) => children;
  Tabs.Screen = ({ options }: { options: { title: string; tabBarIcon: (p: object) => unknown } }) => (
    <>
      <Text>{options.title}</Text>
      {options.tabBarIcon({ focused: true, size: 24 })}
    </>
  );
  return {
    Redirect: ({ href }: { href: string }) => <Text>{`redireciona:${href}`}</Text>,
    Stack: () => <Text>pilha</Text>,
    Tabs,
    router: { replace: jest.fn(), navigate: jest.fn() },
  };
});

jest.mock('../features/auth/AuthContext', () => ({
  useAuth: jest.fn(),
  AuthProvider: ({ children }: { children: unknown }) => children,
}));

jest.mock('../features/participante/participanteService', () => ({
  participanteService: {
    listarEstudos: jest.fn().mockResolvedValue([]),
    listarVisitas: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View };
});

const usuario = { id: 4, nome: 'Paula Participante', email: 'p@clinicalstudypb.test', perfil: 'PARTICIPANTE' };

function autenticacao(campos: object) {
  (useAuth as jest.Mock).mockReturnValue({
    sessao: null,
    carregando: false,
    aviso: null,
    entrar: jest.fn(),
    sair: jest.fn(),
    ...campos,
  });
}

const logado = { sessao: { token: 'jwt', usuario } };

describe('rotas do app', () => {
  it('o layout raiz monta a navegação', async () => {
    await render(<RootLayout />);
    expect(screen.getByText('pilha')).toBeOnTheScreen();
  });

  it('sem sessão, a área logada manda para o login', async () => {
    autenticacao({});
    await render(<AppLayout />);
    expect(screen.getByText('redireciona:/login')).toBeOnTheScreen();
  });

  it('com sessão, mostra as três abas', async () => {
    autenticacao(logado);
    await render(<AppLayout />);
    for (const aba of ['Estudos', 'Visitas', 'Perfil']) expect(screen.getByText(aba)).toBeOnTheScreen();
  });

  it('o login mostra o formulário e o aviso de sessão expirada', async () => {
    autenticacao({ aviso: 'Sua sessão expirou.' });
    await render(<LoginScreen />);
    expect(screen.getByText('Acesso do participante')).toBeOnTheScreen();
    expect(screen.getByText('Sua sessão expirou.')).toBeOnTheScreen();
  });

  it('quem já entrou sai do login', async () => {
    autenticacao(logado);
    await render(<LoginScreen />);
    expect(screen.getByText('redireciona:/')).toBeOnTheScreen();
  });

  it.each([
    ['Estudos', EstudosScreen],
    ['Visitas', VisitasScreen],
    ['Perfil', PerfilScreen],
  ])('a tela de %s só aparece com sessão', async (_nome, Tela) => {
    autenticacao({});
    const semSessao = await render(<Tela />);
    expect(semSessao.toJSON()).toBeNull();

    autenticacao(logado);
    const comSessao = await render(<Tela />);
    expect(comSessao.toJSON()).not.toBeNull();
  });
});
