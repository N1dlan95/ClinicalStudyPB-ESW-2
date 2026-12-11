import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';
import type { StatusEstudo } from '../features/participante/types';

const ETAPA: Record<StatusEstudo, number> = { PLANEJAMENTO: 1, RECRUTAMENTO: 2, EXECUCAO: 3, ENCERRADO: 4 };

/** Em qual das 4 fases o estudo está, como na web. O texto ao lado diz o nome da fase. */
export function TrilhaEstado({ estado }: { estado: StatusEstudo }) {
  const cor = estado === 'ENCERRADO' ? colors.neutral : colors.primary;
  return (
    <View style={styles.trilha} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[1, 2, 3, 4].map((n) => (
        <View key={n} style={[styles.parte, n <= ETAPA[estado] && { backgroundColor: cor }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  trilha: { flexDirection: 'row', gap: 3 },
  parte: { width: 14, height: 5, borderRadius: 2, backgroundColor: colors.divider },
});
