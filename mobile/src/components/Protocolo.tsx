import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { fonteTitulo } from '../theme/fontes';

const MARCOS = ['D0', 'D30', 'D90'];

/** Assinatura visual: a linha do tempo do protocolo. É só decoração. */
export function Protocolo() {
  return (
    <View style={styles.trilho} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.linha} />
      {MARCOS.map((marco) => (
        <View key={marco} style={styles.marco}>
          <View style={styles.ponto} />
          <Text style={styles.rotulo}>{marco}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  trilho: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: 280, marginTop: 24 },
  linha: { position: 'absolute', left: 14, right: 14, top: 6, height: 2, backgroundColor: 'rgba(61, 220, 176, 0.4)' },
  marco: { alignItems: 'center', width: 28, gap: 6 },
  ponto: { width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: colors.sinal, backgroundColor: colors.abismo },
  rotulo: { fontSize: 12, color: colors.sobreEscuro, fontFamily: fonteTitulo },
});
