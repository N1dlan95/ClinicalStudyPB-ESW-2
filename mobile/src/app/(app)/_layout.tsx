import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { Carregando } from '../../components/EstadoTela';
import { useAuth } from '../../features/auth/AuthContext';
import { colors } from '../../theme/colors';

type NomeIcone = ComponentProps<typeof Ionicons>['name'];

function icone(ativo: NomeIcone, inativo: NomeIcone) {
  return ({ focused, size }: { focused: boolean; size: number }) => (
    <Ionicons name={focused ? ativo : inativo} size={size} color={focused ? colors.sinal : colors.sobreEscuro} />
  );
}

/** Navegação base do participante: só abre com sessão ativa (RF02/RF03). */
export default function AppLayout() {
  const { sessao, carregando } = useAuth();

  if (carregando) return <Carregando />;
  if (!sessao) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.sinal,
        tabBarInactiveTintColor: colors.sobreEscuro,
        tabBarStyle: {
          backgroundColor: colors.abismo,
          borderTopColor: colors.abismo,
          // No navegador os rótulos ficavam cortados; no aparelho a altura já considera a área segura
          ...(Platform.OS === 'web' ? { height: 64, paddingBottom: 8, paddingTop: 4 } : null),
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Estudos', tabBarIcon: icone('flask', 'flask-outline') }} />
      <Tabs.Screen name="visitas" options={{ title: 'Visitas', tabBarIcon: icone('calendar', 'calendar-outline') }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icone('person', 'person-outline') }} />
    </Tabs>
  );
}
