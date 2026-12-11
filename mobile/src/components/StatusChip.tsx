import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

export type TipoStatus = 'sucesso' | 'neutro' | 'alerta' | 'info';

const cores: Record<TipoStatus, string> = {
  sucesso: colors.success,
  neutro: colors.neutral,
  alerta: colors.warning,
  info: colors.primary,
};

/** Situação como na web: texto neutro com um ponto de cor, sem selo colorido. */
export function StatusChip({ texto, tipo }: { texto: string; tipo: TipoStatus }) {
  return (
    <View style={styles.chip}>
      <View style={[styles.ponto, { backgroundColor: cores[tipo] }]} />
      <Text style={styles.texto}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 2 },
  ponto: { width: 8, height: 8, borderRadius: 4 },
  texto: { fontSize: 12, fontWeight: '600', color: colors.text },
});
