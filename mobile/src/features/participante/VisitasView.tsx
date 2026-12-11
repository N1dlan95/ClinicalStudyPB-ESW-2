import { useCallback, useState } from 'react';
import { SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { Botao } from '../../components/Botao';
import { Cabecalho } from '../../components/Cabecalho';
import { Card } from '../../components/Card';
import { Carregando, ErroCarregamento, ListaVazia } from '../../components/EstadoTela';
import { StatusChip } from '../../components/StatusChip';
import { FUNCIONALIDADES } from '../../config/funcionalidades';
import { colors } from '../../theme/colors';
import { dataDigitadaParaIso, formatarDataHora, rotuloStatusVisita } from './formatacao';
import type { ParticipanteService } from './participanteService';
import type { PedidoReagendamento, Visita } from './types';
import { useCarregamento } from './useCarregamento';

interface Props {
  servico: ParticipanteService;
  token: string;
}

interface Secao {
  titulo: string;
  vazio: string;
  data: Visita[];
}

/**
 * RF18: próximas visitas e histórico de comparecimento, na mesma tela.
 * RF19: confirmar presença e pedir reagendamento (chave em config/funcionalidades.ts).
 */
export function VisitasView({ servico, token }: Props) {
  const [acaoEmAndamento, setAcaoEmAndamento] = useState<number | null>(null);
  const [erroAcao, setErroAcao] = useState<{ visitaId: number; texto: string } | null>(null);
  const buscar = useCallback(() => servico.listarVisitas(token), [servico, token]);
  const { dados, setDados, erro, carregando, recarregar } = useCarregamento(buscar);

  if (carregando && !dados) return <Carregando />;
  if (erro) return <ErroCarregamento mensagem={erro} onTentarNovamente={recarregar} />;

  const visitas = dados ?? [];
  const secoes: Secao[] = [
    {
      titulo: 'Próximas visitas',
      vazio: 'Nenhuma visita agendada.',
      data: visitas.filter((v) => v.status === 'AGENDADA').sort((a, b) => a.dataHora.localeCompare(b.dataHora)),
    },
    {
      titulo: 'Histórico de comparecimento',
      vazio: 'Nenhuma visita no histórico.',
      data: visitas.filter((v) => v.status !== 'AGENDADA').sort((a, b) => b.dataHora.localeCompare(a.dataHora)),
    },
  ];

  // Devolve true quando deu certo, para o cartão fechar o formulário
  async function executar(visitaId: number, acao: () => Promise<Partial<Visita>>) {
    setAcaoEmAndamento(visitaId);
    setErroAcao(null);
    try {
      const campos = await acao();
      setDados((atual) => (atual ?? []).map((v) => (v.id === visitaId ? { ...v, ...campos } : v)));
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
      keyExtractor={(v) => String(v.id)}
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
      renderItem={({ item }) => (
        <CardVisita
          visita={item}
          ocupado={acaoEmAndamento === item.id}
          erro={erroAcao?.visitaId === item.id ? erroAcao.texto : null}
          onConfirmar={() =>
            executar(item.id, async () => ({
              presencaConfirmadaEm: (await servico.confirmarPresenca(token, item.id)).presencaConfirmadaEm,
            }))
          }
          onReagendar={(pedido) =>
            executar(item.id, async () => {
              await servico.solicitarReagendamento(token, item.id, pedido);
              return { reagendamentoSolicitado: true };
            })
          }
        />
      )}
    />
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
  const [data, setData] = useState('');
  const [motivo, setMotivo] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const confirmada = Boolean(visita.presencaConfirmadaEm);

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
            value={data}
            onChangeText={setData}
            placeholder="Nova data (DD/MM/AAAA)"
            accessibilityLabel="Nova data"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
          <TextInput
            style={styles.campo}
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
              onPress={() => setPedindo(true)}
              desabilitado={ocupado}
            />
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  lista: { paddingBottom: 20 },
  item: { paddingHorizontal: 20, paddingTop: 12 },
  secao: { fontSize: 15, fontWeight: '700', color: colors.text, paddingHorizontal: 20, paddingTop: 20 },
  erro: { color: colors.error, fontSize: 14, marginTop: 8 },
  linha: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  flex: { flex: 1, gap: 2 },
  titulo: { fontSize: 16, fontWeight: '600', color: colors.text },
  texto: { fontSize: 14, color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
  muted12: { fontSize: 12, color: colors.textMuted },
  aviso: { fontSize: 14, fontWeight: '600', borderRadius: 8, padding: 10 },
  avisoSucesso: { color: colors.success, backgroundColor: colors.successBackground },
  avisoAlerta: { color: colors.warning, backgroundColor: colors.warningBackground },
  acoes: { gap: 8, marginTop: 4 },
  campo: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 10, fontSize: 15, color: colors.text },
});
