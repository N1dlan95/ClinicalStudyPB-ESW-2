import { useCallback, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Botao } from '../../components/Botao';
import { Cabecalho } from '../../components/Cabecalho';
import { Card } from '../../components/Card';
import { Carregando, ErroCarregamento, ListaVazia } from '../../components/EstadoTela';
import { StatusChip } from '../../components/StatusChip';
import { colors } from '../../theme/colors';
import { formatarDataHora, rotuloStatusReagendamento, rotuloStatusVisita } from './formatacao';
import type { ParticipanteService } from './participanteService';
import type { SolicitacaoReagendamentoParticipante, Visita } from './types';
import { useCarregamento } from './useCarregamento';

type Aba = 'proximas' | 'reagendamentos' | 'historico';
type EtapaReagendamento = 'confirmar_ja_confirmada' | 'justificativa';

interface DadosVisitasTela {
  visitas: Visita[];
  solicitacoes: SolicitacaoReagendamentoParticipante[];
}

interface Props {
  servico: ParticipanteService;
  token: string;
}

/** RF18: próximas visitas e histórico de comparecimento. RF19: confirmar presença ou pedir reagendamento. */
export function VisitasView({ servico, token }: Props) {
  const [aba, setAba] = useState<Aba>('proximas');
  const [acaoEmAndamento, setAcaoEmAndamento] = useState<number | null>(null);
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [visitaParaReagendar, setVisitaParaReagendar] = useState<Visita | null>(null);
  const [etapaReagendamento, setEtapaReagendamento] = useState<EtapaReagendamento>('justificativa');
  const [justificativa, setJustificativa] = useState('');

  const buscar = useCallback(async (): Promise<DadosVisitasTela> => {
    const [visitas, solicitacoes] = await Promise.all([
      servico.listarVisitas(token),
      servico.listarSolicitacoesReagendamento(token),
    ]);
    return { visitas, solicitacoes };
  }, [servico, token]);
  const { dados, setDados, erro, carregando, recarregar } = useCarregamento(buscar);

  if (carregando && !dados) return <Carregando />;
  if (erro) return <ErroCarregamento mensagem={erro} onTentarNovamente={recarregar} />;

  const visitas = dados?.visitas ?? [];
  const solicitacoes = dados?.solicitacoes ?? [];
  const listaVisitas =
    aba === 'proximas'
      ? visitas.filter((v) => v.status === 'AGENDADA').sort((a, b) => a.dataHora.localeCompare(b.dataHora))
      : visitas.filter((v) => v.status !== 'AGENDADA').sort((a, b) => b.dataHora.localeCompare(a.dataHora));

  async function executar(visitaId: number, acao: (t: string, id: number) => Promise<Visita>) {
    setAcaoEmAndamento(visitaId);
    setErroAcao(null);
    try {
      const atualizada = await acao(token, visitaId);
      const solicitacoesAtualizadas = await servico
        .listarSolicitacoesReagendamento(token)
        .catch(() => solicitacoes);
      setDados((atual) => ({
        visitas: (atual?.visitas ?? []).map((v) => (v.id === atualizada.id ? atualizada : v)),
        solicitacoes: solicitacoesAtualizadas,
      }));
      return true;
    } catch (e) {
      setErroAcao(e instanceof Error ? e.message : 'Não foi possível concluir a operação.');
      return false;
    } finally {
      setAcaoEmAndamento(null);
    }
  }

  function iniciarReagendamento(visita: Visita) {
    setJustificativa('');
    setVisitaParaReagendar(visita);
    setEtapaReagendamento(visita.presencaConfirmada ? 'confirmar_ja_confirmada' : 'justificativa');
  }

  function fecharModalReagendamento() {
    setVisitaParaReagendar(null);
    setJustificativa('');
  }

  async function enviarReagendamento() {
    if (!visitaParaReagendar) return;
    const alvo = visitaParaReagendar;
    const texto = justificativa;
    const ok = await executar(alvo.id, (t, id) => servico.solicitarReagendamento(t, id, texto));
    if (ok) {
      fecharModalReagendamento();
    }
  }

  const enviandoModal = visitaParaReagendar !== null && acaoEmAndamento === visitaParaReagendar.id;

  const itensLista: (Visita | SolicitacaoReagendamentoParticipante)[] =
    aba === 'reagendamentos' ? solicitacoes : listaVisitas;

  return (
    <View style={styles.container}>
      <FlatList
        data={itensLista}
        keyExtractor={(item) => `${aba}-${item.id}`}
        contentContainerStyle={styles.lista}
        onRefresh={recarregar}
        refreshing={carregando}
        ListHeaderComponent={
          <Cabecalho titulo="Visitas">
            <View style={styles.segmento} accessibilityRole="tablist">
              <OpcaoSegmento rotulo="Próximas" ativa={aba === 'proximas'} onPress={() => setAba('proximas')} />
              <OpcaoSegmento
                rotulo="Reagendamentos"
                ativa={aba === 'reagendamentos'}
                onPress={() => setAba('reagendamentos')}
              />
              <OpcaoSegmento rotulo="Histórico" ativa={aba === 'historico'} onPress={() => setAba('historico')} />
            </View>
            {erroAcao && (
              <Text style={styles.erro} accessibilityRole="alert">
                {erroAcao}
              </Text>
            )}
          </Cabecalho>
        }
        ListEmptyComponent={
          <ListaVazia
            mensagem={
              aba === 'proximas'
                ? 'Nenhuma visita agendada.'
                : aba === 'reagendamentos'
                  ? 'Nenhuma solicitação de reagendamento enviada.'
                  : 'Nenhuma visita no histórico.'
            }
          />
        }
        renderItem={({ item }) =>
          aba === 'reagendamentos' ? (
            <ItemSolicitacaoReagendamento solicitacao={item as SolicitacaoReagendamentoParticipante} />
          ) : aba === 'proximas' ? (
            <CardProximaVisita
              visita={item as Visita}
              ocupado={acaoEmAndamento === item.id}
              onConfirmar={() => executar(item.id, servico.confirmarPresenca)}
              onReagendar={() => iniciarReagendamento(item as Visita)}
            />
          ) : (
            <ItemHistorico visita={item as Visita} />
          )
        }
      />

      <Modal
        visible={visitaParaReagendar !== null}
        transparent
        animationType="fade"
        onRequestClose={fecharModalReagendamento}
      >
        <View style={styles.modalFundo}>
          <View style={styles.modalCartao} accessibilityViewIsModal>
            {etapaReagendamento === 'confirmar_ja_confirmada' ? (
              <>
                <Text style={styles.modalTitulo}>Confirmar reagendamento</Text>
                <Text style={styles.modalTexto}>
                  Você já confirmou presença nesta visita, tem certeza que deseja solicitar reagendamento?
                </Text>
                <View style={styles.modalAcoes}>
                  <Botao
                    titulo="Cancelar"
                    variante="neutro"
                    onPress={fecharModalReagendamento}
                    flex
                  />
                  <Botao
                    titulo="Sim, continuar"
                    onPress={() => setEtapaReagendamento('justificativa')}
                    flex
                  />
                </View>
              </>
            ) : (
              <>
                <Text style={styles.modalTitulo}>Solicitar reagendamento</Text>
                {visitaParaReagendar && (
                  <Text style={styles.muted}>
                    {visitaParaReagendar.nome} · {formatarDataHora(visitaParaReagendar.dataHora)}
                  </Text>
                )}
                <View style={styles.campoGrupo}>
                  <Text style={styles.campoRotulo}>Justificativa (opcional)</Text>
                  <TextInput
                    style={styles.campoEntrada}
                    accessibilityLabel="Justificativa (opcional)"
                    placeholder="Informe o motivo do reagendamento, se desejar..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                    numberOfLines={3}
                    maxLength={500}
                    value={justificativa}
                    onChangeText={setJustificativa}
                    editable={!enviandoModal}
                  />
                </View>
                <View style={styles.modalAcoes}>
                  <Botao
                    titulo="Cancelar"
                    variante="neutro"
                    onPress={fecharModalReagendamento}
                    desabilitado={enviandoModal}
                    flex
                  />
                  <Botao
                    titulo="Enviar solicitação"
                    onPress={enviarReagendamento}
                    carregando={enviandoModal}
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

function OpcaoSegmento({ rotulo, ativa, onPress }: { rotulo: string; ativa: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: ativa }}
      style={[styles.opcao, ativa && styles.opcaoAtiva]}
    >
      <Text style={[styles.opcaoTexto, ativa && styles.opcaoTextoAtivo]}>{rotulo}</Text>
    </Pressable>
  );
}

function CardProximaVisita({
  visita,
  ocupado,
  onConfirmar,
  onReagendar,
}: {
  visita: Visita;
  ocupado: boolean;
  onConfirmar: () => void;
  onReagendar: () => void;
}) {
  return (
    <View style={styles.item}>
      <Card>
        <Text style={styles.muted12}>{visita.estudoTitulo}</Text>
        <Text style={styles.titulo}>{visita.nome}</Text>
        <Text style={styles.texto}>{formatarDataHora(visita.dataHora)}</Text>
        <Text style={styles.muted}>{visita.local}</Text>
        {visita.presencaConfirmada && <Text style={[styles.aviso, styles.avisoSucesso]}>Presença confirmada</Text>}
        {visita.reagendamentoSolicitado && (
          <View style={styles.avisoBloco}>
            <Text style={[styles.aviso, styles.avisoAlerta]}>
              Reagendamento solicitado. A coordenação entrará em contato.
            </Text>
            {visita.justificativaReagendamento ? (
              <Text style={styles.justificativaTexto}>
                Justificativa: {visita.justificativaReagendamento}
              </Text>
            ) : null}
          </View>
        )}
        <View style={styles.acoes}>
          {!visita.presencaConfirmada && (
            <Botao titulo="Confirmar presença" onPress={onConfirmar} carregando={ocupado} />
          )}
          {!visita.reagendamentoSolicitado && (
            <Botao titulo="Solicitar reagendamento" variante="secundario" onPress={onReagendar} desabilitado={ocupado} />
          )}
        </View>
      </Card>
    </View>
  );
}

function ItemHistorico({ visita }: { visita: Visita }) {
  const status = rotuloStatusVisita[visita.status];
  return (
    <View style={styles.item}>
      <Card>
        <View style={styles.linha}>
          <View style={styles.flex}>
            <Text style={styles.tituloMenor}>{visita.nome}</Text>
            <Text style={styles.muted}>{formatarDataHora(visita.dataHora)}</Text>
            <Text style={styles.muted12}>{visita.estudoTitulo}</Text>
          </View>
          <StatusChip texto={status.texto} tipo={status.tipo} />
        </View>
      </Card>
    </View>
  );
}

function ItemSolicitacaoReagendamento({
  solicitacao,
}: {
  solicitacao: SolicitacaoReagendamentoParticipante;
}) {
  const status = rotuloStatusReagendamento[solicitacao.status];
  return (
    <View style={styles.item}>
      <Card>
        <View style={styles.linha}>
          <View style={styles.flex}>
            <Text style={styles.muted12}>{solicitacao.estudoTitulo}</Text>
            <Text style={styles.tituloMenor}>{solicitacao.visitaNome}</Text>
            <Text style={styles.muted}>Visita: {formatarDataHora(solicitacao.dataHoraVisita)}</Text>
          </View>
          <StatusChip texto={status.texto} tipo={status.tipo} />
        </View>
        <Text style={styles.texto}>
          {solicitacao.justificativa
            ? `Justificativa: ${solicitacao.justificativa}`
            : 'Sem justificativa informada.'}
        </Text>
        <Text style={styles.muted12}>
          Solicitado em {formatarDataHora(solicitacao.criadoEm)}
          {solicitacao.decididoEm ? ` · Respondido em ${formatarDataHora(solicitacao.decididoEm)}` : ''}
        </Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  lista: { paddingBottom: 20 },
  item: { paddingHorizontal: 20, paddingTop: 12 },
  segmento: { flexDirection: 'row', backgroundColor: colors.divider, borderRadius: 10, padding: 4, gap: 4, marginTop: 12 },
  opcao: { flex: 1, minHeight: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  opcaoAtiva: { backgroundColor: colors.surface },
  opcaoTexto: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  opcaoTextoAtivo: { color: colors.text },
  erro: { color: colors.error, fontSize: 14, marginTop: 8 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1, gap: 2 },
  titulo: { fontSize: 17, fontWeight: '600', color: colors.text },
  tituloMenor: { fontSize: 15, fontWeight: '600', color: colors.text },
  texto: { fontSize: 14, color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
  muted12: { fontSize: 12, color: colors.textMuted },
  avisoBloco: { gap: 4 },
  aviso: { fontSize: 14, fontWeight: '600', borderRadius: 8, padding: 10 },
  avisoSucesso: { color: colors.success, backgroundColor: colors.successBackground },
  avisoAlerta: { color: colors.warning, backgroundColor: colors.warningBackground },
  justificativaTexto: { fontSize: 13, color: colors.textMuted, paddingHorizontal: 4 },
  acoes: { gap: 8, marginTop: 4 },
  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(43, 35, 40, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCartao: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 20,
    gap: 12,
  },
  modalTitulo: { fontSize: 18, fontWeight: '700', color: colors.text },
  modalTexto: { fontSize: 14, color: colors.text, lineHeight: 20 },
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
