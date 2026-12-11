import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { fonteTitulo } from '../theme/fontes';

export function Cabecalho({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children?: ReactNode }) {
  return (
    <View style={styles.cabecalho}>
      {subtitulo && <Text style={styles.subtitulo}>{subtitulo}</Text>}
      <Text style={styles.titulo} accessibilityRole="header">
        {titulo}
      </Text>
      <View style={styles.tracoSinal} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  cabecalho: {
    backgroundColor: colors.abismo,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 20,
    gap: 4,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  subtitulo: { fontSize: 14, color: colors.sobreEscuro },
  titulo: { fontSize: 30, fontWeight: '700', color: '#FFFFFF', fontFamily: fonteTitulo },
  tracoSinal: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.sinal, marginTop: 4 },
});
