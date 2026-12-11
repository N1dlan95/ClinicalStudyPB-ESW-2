import { StyleSheet, type ViewStyle } from 'react-native';
import { colors } from './colors';

/** Em telas largas (tablet e navegador) o conteúdo fica numa coluna central. */
export const coluna: ViewStyle = { width: '100%', maxWidth: 640, alignSelf: 'center' };

export const telaStyles = StyleSheet.create({
  // O fundo escuro aparece só atrás da barra de status; as telas pintam o resto
  tela: { flex: 1, backgroundColor: colors.abismo },
});
