import { useCallback, useState } from 'react';
import { Modal, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { Botao } from '../../components/Botao';
import { Cabecalho } from '../../components/Cabecalho';
import { Card } from '../../components/Card';
import { Carregando, ErroCarregamento, ListaVazia } from '../../components/EstadoTela';
import { StatusChip } from '../../components/StatusChip';
import { FUNCIONALIDADES } from '../../config/funcionalidades';
import { colors } from '../../theme/colors';
import { fonteTitulo } from '../../theme/fontes';
import { coluna } from '../../theme/telaStyles';
import {
  dataDigitadaParaIso,
  formatarData,
  formatarDataHora,
  rotuloStatusSolicitacao,
  rotuloStatusVisita,
} from './formatacao';
import type { ParticipanteService } from './participanteService';
import type { PedidoReagendamento, SolicitacaoReagendamento, Visita } from './types';
import { useCarregamento } from './useCarregamento';

interface Props {
  servico: ParticipanteService;
  token: string;
}

type ItemSecao =
  | { tipo: 'visita'; visita: Visita }
  | { tipo: 'solicitacao'; solicitacao: SolicitacaoReagendamento };

interface Secao {
  titulo: string;
  vazio: string;
  data: ItemSecao[];
}

interface DadosVisitas {
  visitas: Visita[];
  solicitacoes: SolicitacaoReagendamento[];
}

/**
 * RF18: próximas visitas e histórico de comparecimento, na mesma tela.
 * RF19: confirmar presença, pedir reagendamento e acompanhar solicitações enviadas.
 */
export function VisitasView({ servico, token }: Props) {
  const [acaoEmAndamento, setAcaoEmAndamento] = useState<number | null>(null);
  const [erroAcao, setErroAcao] = useState<{ visitaId: number; texto: string } | null>(null);
  const buscar = useCallback(async (): Promise<DadosVisitas> => {
    const visitas = await servico.listarVisitas(token);
    const solicitacoes = servico.listarSolicitacoesReagendamento
      ? await servico.listarSolicitacoesReagendamento(token).catch(() => [])
      : [];
    return { visitas, solicitacoes };
  }, [servico, token]);
  const { dados, setDados, erro, carregando, recarregar } = useCarregamento(buscar);

  if (carregando && !dados) return <Carregando />;
  if (erro) return <ErroCarregamento mensagem={erro} onTentarNovamente={recarregar} />;

  const visitas = dados?.visitas ?? [];
  const solicitacoes = dados?.solicitacoes ?? [];
  const secoes: Secao[] = [
    {
      titulo: 'Próximas visitas',
      vazio: 'Nenhuma visita agendada.',
      data: visitas
        .filter((v) => v.status === 'AGENDADA')
        .sort((a, b) => a.dataHora.localeCompare(b.dataHora))
        .map((visita) => ({ tipo: 'visita', visita })),
    },
    ...(solicitacoes.length > 0
      ? [
          {
            titulo: 'Solicitações de reagendamento',
            vazio: 'Nenhuma solicitação de reagendamento enviada.',
            data: solicitacoes.map((solicitacao) => ({ tipo: 'solicitacao' as const, solicitacao })),
          },
        ]
      : []),
    {
      titulo: 'Histórico de comparecimento',
      vazio: 'Nenhuma visita no histórico.',
      data: visitas
        .filter((v) => v.status !== 'AGENDADA')
        .sort((a, b) => b.dataHora.localeCompare(a.dataHora))
        .map((visita) => ({ tipo: 'visita', visita })),
    },
  ];

  // Devolve true quando deu certo, para o cartão fechar o formulário
  async function executar(visitaId: number, acao: () => Promise<Partial<Visita>>) {
    setAcaoEmAndamento(visitaId);
    setErroAcao(null);
    try {
      const campos = await acao();
      const solicitacoesAtualizadas = servico.listarSolicitacoesReagendamento
        ? await servico.listarSolicitacoesReagendamento(token).catch(() => solicitacoes)
        : solicitacoes;
      setDados((atual) => ({
        visitas: (atual?.visitas ?? []).map((v) => (v.id === visitaId ? { ...v, ...campos } : v)),
        solicitacoes: solicitacoesAtualizadas,
      }));
      return true;
    } catch (e) {
      setErroAcao({ visitaId, texto: e instanceof Error ? e.message : 'Não foi possível concluir a operação.' });
      return false;
    } finally {
      setAcaoEmAndamento(null);
    }
  }

  return (
    <SectionList
      sections={secoes}
      keyExtractor={(item) =>
        item.tipo === 'visita' ? `v-${item.visita.id}` : `s-${item.solicitacao.id}`
      }
      style={styles.fundo}
      contentContainerStyle={styles.lista}
      onRefresh={recarregar}
      refreshing={carregando}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={<Cabecalho titulo="Visitas" />}
      renderSectionHeader={({ section }) => (
        <Text style={styles.secao} accessibilityRole="header">
          {section.titulo}
        </Text>
      )}
      renderSectionFooter={({ section }) => (section.data.length === 0 ? <ListaVazia mensagem={section.vazio} /> : null)}
      renderItem={({ item }) =>
        item.tipo === 'solicitacao' ? (
          <CardSolicitacaoReagendamento solicitacao={item.solicitacao} />
        ) : (
          <CardVisita
            visita={item.visita}
            ocupado={acaoEmAndamento === item.visita.id}
            erro={erroAcao?.visitaId === item.visita.id ? erroAcao.texto : null}
            onConfirmar={() =>
              executar(item.visita.id, async () => ({
                presencaConfirmadaEm: (await servico.confirmarPresenca(token, item.visita.id)).presencaConfirmadaEm,
              }))
            }
            onReagendar={(pedido) =>
              executar(item.visita.id, async () => {
                await servico.solicitarReagendamento(token, item.visita.id, pedido);
                return { reagendamentoSolicitado: true };
              })
            }
          />
        )
      }
    />
  );
}

function CardSolicitacaoReagendamento({ solicitacao }: { solicitacao: SolicitacaoReagendamento }) {
  const status = rotuloStatusSolicitacao[solicitacao.status];
  return (
    <View style={styles.itemSolicitacao}>
      <Card>
        <View style={styles.linha}>
          <View style={styles.flex}>
            {solicitacao.estudoTitulo ? <Text style={styles.muted12}>{solicitacao.estudoTitulo}</Text> : null}
            <Text style={styles.titulo}>{solicitacao.visitaNome}</Text>
            {solicitacao.dataSugerida && (
              <Text style={styles.texto}>Nova data sugerida: {formatarData(solicitacao.dataSugerida)}</Text>
            )}
          </View>
          <StatusChip texto={status.texto} tipo={status.tipo} />
        </View>
        {solicitacao.motivo ? <Text style={styles.muted}>Motivo: {solicitacao.motivo}</Text> : null}
        {solicitacao.justificativa ? (
          <Text style={styles.texto}>Resposta da coordenação: {solicitacao.justificativa}</Text>
        ) : null}
        {solicitacao.criadaEm ? (
          <Text style={styles.muted12}>
            Solicitado em {formatarDataHora(solicitacao.criadaEm)}
            {solicitacao.decididaEm ? ` · Respondido em ${formatarDataHora(solicitacao.decididaEm)}` : ''}
          </Text>
        ) : null}
      </Card>
    </View>
  );
}

function CardVisita({
  visita,
  ocupado,
  erro,
  onConfirmar,
  onReagendar,
}: {
  visita: Visita;
  ocupado: boolean;
  erro: string | null;
  onConfirmar: () => void;
  onReagendar: (pedido: PedidoReagendamento) => Promise<boolean>;
}) {
  const status = rotuloStatusVisita[visita.status];
  const mostrarAcoes = FUNCIONALIDADES.confirmarPresencaEReagendamento && visita.status === 'AGENDADA';
  return (
    <View style={styles.item}>
      {/* Marco na linha do tempo: cheio para o que está por vir, vazado para o que já passou */}
      <View style={styles.trilho}>
        <View style={styles.trilhoLinha} />
        <View style={[styles.trilhoPonto, visita.status !== 'AGENDADA' && styles.trilhoPontoPassado]} />
      </View>
      <View style={styles.flex}>
      <Card>
        <View style={styles.linha}>
          <View style={styles.flex}>
            <Text style={styles.muted12}>{visita.estudoTitulo}</Text>
            <Text style={styles.titulo}>{visita.nome}</Text>
            <Text style={styles.texto}>{formatarDataHora(visita.dataHora)}</Text>
            {visita.local && <Text style={styles.muted}>{visita.local}</Text>}
          </View>
          <StatusChip texto={status.texto} tipo={status.tipo} />
        </View>
        {mostrarAcoes && (
          <AcoesRf19 visita={visita} ocupado={ocupado} onConfirmar={onConfirmar} onReagendar={onReagendar} />
        )}
        {erro && (
          <Text style={styles.erro} accessibilityRole="alert">
            {erro}
          </Text>
        )}
      </Card>
      </View>
    </View>
  );
}

// RF19: só aparece com FUNCIONALIDADES.confirmarPresencaEReagendamento ligado
function AcoesRf19({
  visita,
  ocupado,
  onConfirmar,
  onReagendar,
}: {
  visita: Visita;
  ocupado: boolean;
  onConfirmar: () => void;
  onReagendar: (pedido: PedidoReagendamento) => Promise<boolean>;
}) {
  const [pedindo, setPedindo] = useState(false);
  const [confirmandoReagendamento, setConfirmandoReagendamento] = useState(false);
  const [data, setData] = useState('');
  const [motivo, setMotivo] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const confirmada = Boolean(visita.presencaConfirmadaEm);

  function iniciarReagendamento() {
    if (confirmada) {
      setConfirmandoReagendamento(true);
    } else {
      setPedindo(true);
    }
  }

  async function enviar() {
    const dataSugerida = dataDigitadaParaIso(data);
    if (!dataSugerida) return setAviso('Informe a data no formato DD/MM/AAAA.');
    if (!motivo.trim()) return setAviso('Informe o motivo do pedido.');
    setAviso(null);
    if (await onReagendar({ dataSugerida, motivo: motivo.trim() })) setPedindo(false);
  }

  return (
    <>
      {confirmada && <Text style={[styles.aviso, styles.avisoSucesso]}>Presença confirmada</Text>}
      {visita.reagendamentoSolicitado && (
        <Text style={[styles.aviso, styles.avisoAlerta]}>Reagendamento solicitado. A coordenação entrará em contato.</Text>
      )}
      {pedindo ? (
        <View style={styles.acoes}>
          <TextInput
            style={styles.campo}
            placeholderTextColor={colors.textMuted}
            value={data}
            onChangeText={setData}
            placeholder="Nova data (DD/MM/AAAA)"
            accessibilityLabel="Nova data"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
          <TextInput
            style={styles.campo}
            placeholderTextColor={colors.textMuted}
            value={motivo}
            onChangeText={setMotivo}
            placeholder="Motivo do pedido"
            accessibilityLabel="Motivo do pedido"
            maxLength={500}
          />
          {aviso && (
            <Text style={styles.erro} accessibilityRole="alert">
              {aviso}
            </Text>
          )}
          <Botao titulo="Enviar pedido" onPress={enviar} carregando={ocupado} />
          <Botao titulo="Cancelar" variante="neutro" onPress={() => setPedindo(false)} desabilitado={ocupado} />
        </View>
      ) : (
        <View style={styles.acoes}>
          {!confirmada && <Botao titulo="Confirmar presença" onPress={onConfirmar} carregando={ocupado} />}
          {!visita.reagendamentoSolicitado && (
            <Botao
              titulo="Solicitar reagendamento"
              variante="secundario"
              onPress={iniciarReagendamento}
              desabilitado={ocupado}
            />
          )}
        </View>
      )}
      <Modal
        visible={confirmandoReagendamento}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmandoReagendamento(false)}
      >
        <View style={styles.modalFundo}>
          <View style={styles.modalCartao} accessibilityViewIsModal>
            <Text style={styles.modalTitulo}>Confirmar reagendamento</Text>
            <Text style={styles.texto}>
              Você já confirmou presença nesta visita, tem certeza que deseja solicitar reagendamento?
            </Text>
            <View style={styles.modalAcoes}>
              <Botao
                titulo="Cancelar"
                variante="neutro"
                onPress={() => setConfirmandoReagendamento(false)}
                flex
              />
              <Botao
                titulo="Sim, continuar"
                onPress={() => {
                  setConfirmandoReagendamento(false);
                  setPedindo(true);
                }}
                flex
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fundo: { backgroundColor: colors.background },
  lista: { ...coluna, paddingBottom: 20 },
  trilho: { width: 14, alignItems: 'center', marginRight: 10 },
  trilhoLinha: { position: 'absolute', top: 0, bottom: -12, width: 2, backgroundColor: colors.divider },
  trilhoPonto: { width: 14, height: 14, borderRadius: 7, marginTop: 20, backgroundColor: colors.primary },
  trilhoPontoPassado: { backgroundColor: colors.background, borderWidth: 3, borderColor: colors.neutral },
  item: { flexDirection: 'row', paddingHorizontal: 20, paddingTop: 12 },
  itemSolicitacao: { paddingHorizontal: 20, paddingTop: 12 },
  secao: { fontSize: 18, fontWeight: '700', color: colors.text, fontFamily: fonteTitulo, paddingHorizontal: 20, paddingTop: 20 },
  erro: { color: colors.error, fontSize: 14, marginTop: 8 },
  linha: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  flex: { flex: 1, gap: 2 },
  titulo: { fontSize: 18, fontWeight: '700', color: colors.text, fontFamily: fonteTitulo },
  texto: { fontSize: 14, color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
  muted12: { fontSize: 12, color: colors.textMuted },
  aviso: { fontSize: 14, fontWeight: '600', borderRadius: 8, padding: 10 },
  avisoSucesso: { color: colors.success, backgroundColor: colors.successBackground },
  avisoAlerta: { color: colors.warning, backgroundColor: colors.warningBackground },
  acoes: { gap: 8, marginTop: 4 },
  campo: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 10, fontSize: 15, color: colors.text },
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
  modalAcoes: { flexDirection: 'row', gap: 8, marginTop: 4 },
});
