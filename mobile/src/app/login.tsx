import { Redirect, router } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Protocolo } from '../components/Protocolo';
import { USE_MOCK_API } from '../config/env';
import { useAuth } from '../features/auth/AuthContext';
import { LoginForm } from '../features/auth/LoginForm';
import { colors } from '../theme/colors';
import { fonteTitulo } from '../theme/fontes';
import { coluna } from '../theme/telaStyles';

export default function LoginScreen() {
  const { sessao, aviso, entrar } = useAuth();

  if (sessao) {
    return <Redirect href="/" />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.cabecalho}>
            <Text style={styles.titulo} accessibilityRole="header">
              ClinicalStudyPB
            </Text>
            <Text style={styles.subtitulo}>Acesso do participante</Text>
            <Protocolo />
          </View>

          <View style={styles.corpo}>
          {aviso && (
            <View style={styles.avisoSessao} accessible accessibilityRole="alert" accessibilityLiveRegion="polite">
              <Text style={styles.avisoSessaoTexto}>{aviso}</Text>
            </View>
          )}

          <LoginForm
            onSubmit={async (credenciais) => {
              await entrar(credenciais);
              router.replace('/');
            }}
          />

          {USE_MOCK_API && (
            <Text style={styles.aviso}>Modo demonstração: participante@clinicalstudy.pb / senha123</Text>
          )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.abismo },
  flex: { flex: 1 },
  container: { flexGrow: 1, backgroundColor: colors.background },
  cabecalho: {
    alignItems: 'center',
    backgroundColor: colors.abismo,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 28,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  corpo: { ...coluna, maxWidth: 420, padding: 24 },
  titulo: { fontSize: 32, fontWeight: '700', color: '#FFFFFF', fontFamily: fonteTitulo },
  subtitulo: { fontSize: 16, color: colors.sinal, marginTop: 4 },
  aviso: { marginTop: 24, textAlign: 'center', fontSize: 12, color: colors.textMuted },
  avisoSessao: { backgroundColor: colors.warningBackground, borderRadius: 8, padding: 12, marginBottom: 16 },
  avisoSessaoTexto: { color: colors.warningStrong, fontSize: 14 },
});
