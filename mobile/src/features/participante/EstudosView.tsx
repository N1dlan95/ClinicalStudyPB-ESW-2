import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Botao } from '../../components/Botao';
import { Cabecalho } from '../../components/Cabecalho';
import { Card } from '../../components/Card';
import { Carregando, ErroCarregamento, ListaVazia } from '../../components/EstadoTela';
import { StatusChip } from '../../components/StatusChip';
import { TrilhaEstado } from '../../components/TrilhaEstado';
import { FUNCIONALIDADES } from '../../config/funcionalidades';
import { colors } from '../../theme/colors';
import { fonteTitulo } from '../../theme/fontes';
import { coluna } from '../../theme/telaStyles';
import { formatarData, formatarDataHora, rotuloParticipacao, rotuloStatusEstudo } from './formatacao';
import type { ParticipanteService } from './participanteService';
import type { EstudoParticipante } from './types';
import { useCarregamento } from './useCarregamento';

interface Props {
  servico: ParticipanteService;
  token: string;
  nomeUsuario: string;
  onVerVisitas: () => void;
}

type EtapaRetirada = 'formulario' | 'confirmacao';

/** RF17: estudos em que o participante foi incluído, com próxima visita e ação de retirada (RF20). */
export function EstudosView({ servico, token, nomeUsuario, onVerVisitas }: Props) {
  const buscar = useCallback(() => servico.listarEstudos(token), [servico, token]);
  const { dados, setDados, erro, carregando, recarregar } = useCarregamento(buscar);

  const [estudoRetirada, setEstudoRetirada] = useState<EstudoParticipante | null>(null);
  const [etapa, setEtapa] = useState<EtapaRetirada>('formulario');
  const [motivo, setMotivo] = useState('');
  const [erroMotivo, setErroMotivo] = useState<string | null>(null);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (carregando && !dados) return <Carregando />;
  if (erro) return <ErroCarregamento mensagem={erro} onTentarNovamente={recarregar} />;

  function abrirRetirada(estudo: EstudoParticipante) {
    setEstudoRetirada(estudo);
    setEtapa('formulario');
    setMotivo('');
    setErroMotivo(null);
    setErroEnvio(null);
  }

  function fecharRetirada() {
    if (enviando) return;
    setEstudoRetirada(null);
    setMotivo('');
    setErroMotivo(null);
    setErroEnvio(null);
  }

  function avancarConfirmacao() {
    if (!motivo.trim()) {
      setErroMotivo('Informe o motivo da retirada.');
      return;
    }
    setErroMotivo(null);
    setErroEnvio(null);
    setEtapa('confirmacao');
  }

  async function confirmarRetirada() {
    if (!estudoRetirada) return;
    setEnviando(true);
    setErroEnvio(null);
    try {
      await servico.solicitarRetirada(token, estudoRetirada.id, { motivo: motivo.trim() });
      const idAtualizado = estudoRetirada.id;
      setDados((atuais) =>
        (atuais ?? []).map((e) => (e.id === idAtualizado ? { ...e, retiradaSolicitada: true } : e)),
      );
      setEstudoRetirada(null);
      setMotivo('');
    } catch (e) {
      setErroEnvio(e instanceof Error ? e.message : 'Não foi possível enviar a solicitação de retirada.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={dados ?? []}
        keyExtractor={(e) => String(e.candidatoId)}
        ListHeaderComponent={<Cabecalho titulo="Meus estudos" subtitulo={`Olá, ${nomeUsuario}`} />}
        ListEmptyComponent={<ListaVazia mensagem="Você ainda não participa de nenhum estudo." />}
        contentContainerStyle={styles.lista}
        onRefresh={recarregar}
        refreshing={carregando}
        renderItem={({ item }) => (
          <CardEstudo
            estudo={item}
            onVerVisitas={onVerVisitas}
            onSolicitarRetirada={() => abrirRetirada(item)}
          />
        )}
      />

      <Modal
        visible={estudoRetirada !== null}
        transparent
        animationType="fade"
        onRequestClose={fecharRetirada}
      >
        <View style={styles.modalFundo}>
          <View style={styles.modalCartao} accessibilityViewIsModal>
            {etapa === 'formulario' ? (
              <>
                <Text style={styles.modalTitulo}>Solicitar retirada do estudo</Text>
                {estudoRetirada && <Text style={styles.muted}>{estudoRetirada.titulo}</Text>}
                <View style={styles.avisoConsequencias}>
                  <Text style={styles.avisoConsequenciasTexto}>
                    Atenção: ao solicitar a retirada voluntária deste estudo, seu pedido será enviado à
                    coordenação. Caso aprovado, suas visitas futuras agendadas serão canceladas e sua vaga
                    no estudo será liberada.
                  </Text>
                </View>
                <View style={styles.campoGrupo}>
                  <Text style={styles.campoRotulo}>Motivo da retirada *</Text>
                  <TextInput
                    style={styles.campoEntrada}
                    accessibilityLabel="Motivo da retirada"
                    placeholder="Descreva o motivo do pedido de retirada"
                    placeholderTextColor={colors.textMuted}
                    multiline
                    numberOfLines={3}
                    maxLength={500}
                    value={motivo}
                    onChangeText={(texto) => {
                      setMotivo(texto);
                      setErroMotivo(null);
                    }}
                  />
                  {erroMotivo && (
                    <Text style={styles.erro} accessibilityRole="alert">
                      {erroMotivo}
                    </Text>
                  )}
                </View>
                <View style={styles.modalAcoes}>
                  <Botao titulo="Cancelar" variante="neutro" onPress={fecharRetirada} flex />
                  <Botao titulo="Continuar" variante="perigoSolido" onPress={avancarConfirmacao} flex />
                </View>
              </>
            ) : (
              <>
                <Text style={styles.modalTitulo}>Confirmar solicitação de retirada</Text>
                <Text style={styles.texto}>
                  Tem certeza que deseja solicitar a retirada do estudo{' '}
                  <Text style={styles.negrito}>{estudoRetirada?.titulo}</Text>? A coordenação será
                  notificada para analisar o pedido.
                </Text>
                <Text style={styles.muted}>Motivo informado: {motivo.trim()}</Text>
                {erroEnvio && (
                  <Text style={styles.erro} accessibilityRole="alert">
                    {erroEnvio}
                  </Text>
                )}
                <View style={styles.modalAcoes}>
                  <Botao
                    titulo="Voltar"
                    variante="neutro"
                    onPress={() => {
                      setErroEnvio(null);
                      setEtapa('formulario');
                    }}
                    desabilitado={enviando}
                    flex
                  />
                  <Botao
                    titulo="Confirmar retirada"
                    variante="perigoSolido"
                    onPress={confirmarRetirada}
                    carregando={enviando}
                    flex
                  />
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function CardEstudo({
  estudo,
  onVerVisitas,
  onSolicitarRetirada,
}: {
  estudo: EstudoParticipante;
  onVerVisitas: () => void;
  onSolicitarRetirada: () => void;
}) {
  const participacao = rotuloParticipacao[estudo.participacao];
  const retirado = estudo.participacao === 'RETIRADO';
  const podeSolicitarRetirada =
    FUNCIONALIDADES.solicitarRetirada && estudo.participacao === 'INCLUIDO' && estudo.estado !== 'ENCERRADO';
  const periodo =
    retirado && estudo.retiradaEm
      ? `Retirado em ${formatarData(estudo.retiradaEm)}`
      : `Desde ${formatarData(estudo.dataInclusao)}`;

  return (
    <View style={styles.item}>
      <Card>
        <View style={styles.linha}>
          <StatusChip texto={participacao.texto} tipo={participacao.tipo} />
          <Text style={styles.periodo}>{periodo}</Text>
        </View>
        <Text style={styles.titulo}>{estudo.titulo}</Text>
        <Text style={styles.muted}>Responsável: {estudo.responsavel}</Text>
        <View style={styles.fase}>
          <TrilhaEstado estado={estudo.estado} />
          <Text style={styles.muted}>Estudo: {rotuloStatusEstudo[estudo.estado].texto}</Text>
        </View>
        {estudo.proximaVisita && (
          <View style={styles.proxima}>
            <Ionicons name="calendar-outline" size={22} color={colors.sinal} />
            <View style={styles.flex}>
              <Text style={styles.proximaRotulo}>Próxima visita</Text>
              <Text style={styles.proximaTexto}>
                {formatarDataHora(estudo.proximaVisita.dataHora)} · {estudo.proximaVisita.nome}
              </Text>
            </View>
          </View>
        )}
        {podeSolicitarRetirada && estudo.retiradaSolicitada && (
          <Text style={styles.sucesso} accessibilityRole="text">
            Solicitação de retirada enviada à coordenação.
          </Text>
        )}
        <View style={styles.rodapeCard}>
          <Pressable onPress={onVerVisitas} accessibilityRole="link" style={styles.link}>
            <Text style={styles.linkTexto}>{retirado ? 'Ver histórico' : 'Ver visitas'}</Text>
          </Pressable>
          {podeSolicitarRetirada && !estudo.retiradaSolicitada && (
            <Botao titulo="Solicitar retirada" variante="perigo" onPress={onSolicitarRetirada} />
          )}
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  lista: { ...coluna, paddingBottom: 20 },
  item: { paddingHorizontal: 20, paddingTop: 12 },
  linha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  periodo: { fontSize: 12, color: colors.textMuted },
  titulo: { fontSize: 20, fontWeight: '700', color: colors.text, fontFamily: fonteTitulo },
  fase: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  texto: { fontSize: 14, color: colors.text, lineHeight: 20 },
  negrito: { fontWeight: '700' },
  muted: { fontSize: 14, color: colors.textMuted },
  flex: { flex: 1 },
  proxima: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    backgroundColor: colors.abismo,
    borderRadius: 8,
    padding: 14,
  },
  proximaRotulo: { fontSize: 12, color: colors.sobreEscuro },
  proximaTexto: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  rodapeCard: { gap: 8 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkTexto: { fontSize: 14, fontWeight: '600', color: colors.primary },
  sucesso: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.success,
    backgroundColor: colors.successBackground,
    borderRadius: 8,
    padding: 10,
  },
  erro: { fontSize: 14, color: colors.error },
  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(6, 37, 45, 0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCartao: {
    ...coluna,
    maxWidth: 460,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 20,
    gap: 12,
  },
  modalTitulo: { fontSize: 18, fontWeight: '700', color: colors.text },
  avisoConsequencias: {
    backgroundColor: colors.warningBackground,
    borderRadius: 8,
    padding: 12,
  },
  avisoConsequenciasTexto: { fontSize: 13, color: colors.warningStrong, lineHeight: 19 },
  campoGrupo: { gap: 6 },
  campoRotulo: { fontSize: 13, fontWeight: '600', color: colors.text },
  campoEntrada: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    minHeight: 80,
    textAlignVertical: 'top',
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.background,
  },
  modalAcoes: { flexDirection: 'row', gap: 8, marginTop: 4 },
});
