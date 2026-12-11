package clinicalstudypb.solicitacao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

import clinicalstudypb.candidato.Candidato;
import clinicalstudypb.candidato.RetiradaService;
import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.candidato.dto.RetiradaRequest;
import clinicalstudypb.config.erro.RecursoNaoEncontradoException;
import clinicalstudypb.config.erro.RegraNegocioException;
import clinicalstudypb.config.erro.ValidacaoException;
import clinicalstudypb.estudo.EstadoEstudo;
import clinicalstudypb.estudo.Estudo;
import clinicalstudypb.estudo.EstudoRepository;
import clinicalstudypb.solicitacao.dto.AprovacaoRequest;
import clinicalstudypb.solicitacao.dto.RecusaRequest;
import clinicalstudypb.usuario.Perfil;
import clinicalstudypb.usuario.Usuario;
import clinicalstudypb.usuario.UsuarioRepository;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.Visita;
import clinicalstudypb.visita.VisitaService;
import clinicalstudypb.visita.dto.VisitaReagendamentoRequest;
import clinicalstudypb.visitaprevista.VisitaPrevista;

// Task 4341: o coordenador lista e decide os pedidos; aprovar aplica o reagendamento ou a retirada
@ExtendWith(MockitoExtension.class)
class SolicitacaoServiceTest {

	private static final Long COORDENADOR = 3L;

	@Mock
	private SolicitacaoRepository solicitacoes;

	@Mock
	private EstudoRepository estudos;

	@Mock
	private UsuarioRepository usuarios;

	@Mock
	private VisitaService visitas;

	@Mock
	private RetiradaService retiradas;

	private SolicitacaoService servico;

	private Usuario coordenador;
	private Candidato participante;
	private Visita visita;

	@BeforeEach
	void configurar() {
		servico = new SolicitacaoService(solicitacoes, estudos, usuarios, visitas, retiradas);
		coordenador = new Usuario("Carlos Coordenador", "coord@teste.com", null, Perfil.COORDENADOR, "hash");
		Usuario pesquisadora = new Usuario("Ana Pesquisadora", "pesq@teste.com", null, Perfil.PESQUISADOR, "hash");
		Estudo estudo = new Estudo("Estudo do Sono", "Objetivo", pesquisadora, LocalDate.of(2026, 1, 1), null, 10);
		ReflectionTestUtils.setField(estudo, "id", 3L);
		ReflectionTestUtils.setField(estudo, "estado", EstadoEstudo.EXECUCAO);
		participante = new Candidato(estudo, "Paula Participante", "paula@teste.com", null, LocalDate.of(1990, 5, 20));
		ReflectionTestUtils.setField(participante, "id", 7L);
		ReflectionTestUtils.setField(participante, "status", StatusCandidato.INCLUIDO);
		VisitaPrevista prevista = new VisitaPrevista(estudo, 2, "Seguimento de 30 dias", 30, 3, null);
		visita = new Visita(participante, prevista, LocalDate.now().plusDays(2).atTime(9, 30), "Consultório 1",
				coordenador);
		ReflectionTestUtils.setField(visita, "id", 12L);
	}

	// ---- Lista

	@Test
	void listaFiltraPorStatusEPorTipo() {
		Solicitacao reagendamento = pedidoDeReagendamento(LocalDate.now().plusDays(4));
		Solicitacao retirada = Solicitacao.retirada(participante, "Mudança de cidade");
		Solicitacao recusada = Solicitacao.retirada(participante, "Outro motivo");
		recusada.recusar(coordenador, "Conversamos e você decidiu continuar");
		when(estudos.existsById(3L)).thenReturn(true);
		when(solicitacoes.findByParticipanteEstudoIdOrderByCriadoEmDesc(3L))
				.thenReturn(List.of(reagendamento, retirada, recusada));

		assertThat(servico.listarDoEstudo(3L, null, null)).hasSize(3);
		assertThat(servico.listarDoEstudo(3L, StatusSolicitacao.PENDENTE, null)).hasSize(2);
		assertThat(servico.listarDoEstudo(3L, StatusSolicitacao.PENDENTE, TipoSolicitacao.RETIRADA)).singleElement()
				.satisfies(item -> assertThat(item.motivo()).isEqualTo("Mudança de cidade"));
	}

	@Test
	void listaDeEstudoInexistenteResponde404() {
		when(estudos.existsById(99L)).thenReturn(false);

		assertThatThrownBy(() -> servico.listarDoEstudo(99L, null, null))
				.isInstanceOf(RecursoNaoEncontradoException.class);
	}

	// ---- Aprovar reagendamento

	@Test
	void aprovarReagendamentoMarcaADataPedidaNoMesmoHorarioELocal() {
		LocalDate dataPedida = LocalDate.now().plusDays(4);
		Solicitacao pedido = pedidoDeReagendamento(dataPedida);
		prepararDecisao(pedido);

		var resposta = servico.aprovar(30L, null, COORDENADOR);

		ArgumentCaptor<VisitaReagendamentoRequest> reagendamento = ArgumentCaptor.forClass(VisitaReagendamentoRequest.class);
		verify(visitas).reagendar(eq(12L), reagendamento.capture());
		assertThat(reagendamento.getValue().dataHora()).isEqualTo(dataPedida.atTime(LocalTime.of(9, 30)));
		assertThat(reagendamento.getValue().local()).isEqualTo("Consultório 1");
		assertThat(resposta.status()).isEqualTo(StatusSolicitacao.APROVADA);
		assertThat(resposta.decididaPor()).isEqualTo("Carlos Coordenador");
		verifyNoInteractions(retiradas);
	}

	@Test
	void coordenadorPodeAprovarComOutraDataEHora() {
		Solicitacao pedido = pedidoDeReagendamento(LocalDate.now().plusDays(4));
		prepararDecisao(pedido);
		LocalDateTime outra = LocalDate.now().plusDays(5).atTime(14, 0);

		servico.aprovar(30L, new AprovacaoRequest(outra), COORDENADOR);

		ArgumentCaptor<VisitaReagendamentoRequest> reagendamento = ArgumentCaptor.forClass(VisitaReagendamentoRequest.class);
		verify(visitas).reagendar(eq(12L), reagendamento.capture());
		assertThat(reagendamento.getValue().dataHora()).isEqualTo(outra);
	}

	@Test
	void dataPedidaQueJaPassouPrecisaDeNovaData() {
		Solicitacao pedido = pedidoDeReagendamento(LocalDate.now().minusDays(1));
		when(solicitacoes.buscarParaAtualizar(30L)).thenReturn(Optional.of(pedido));

		assertThatThrownBy(() -> servico.aprovar(30L, null, COORDENADOR)).isInstanceOf(ValidacaoException.class);
		assertThat(pedido.isPendente()).isTrue();
	}

	@Test
	void visitaQueNaoEstaMaisAgendadaNaoEReagendada() {
		Solicitacao pedido = pedidoDeReagendamento(LocalDate.now().plusDays(4));
		ReflectionTestUtils.setField(visita, "status", StatusVisita.CANCELADA);
		when(solicitacoes.buscarParaAtualizar(30L)).thenReturn(Optional.of(pedido));

		assertThatThrownBy(() -> servico.aprovar(30L, null, COORDENADOR))
				.satisfies(erro -> conflito(erro, "VISITA_NAO_AGENDADA"));
		verifyNoInteractions(visitas);
	}

	@Test
	void reagendamentoDeParticipanteJaRetiradoERecusado() {
		Solicitacao pedido = pedidoDeReagendamento(LocalDate.now().plusDays(4));
		ReflectionTestUtils.setField(participante, "status", StatusCandidato.RETIRADO);
		when(solicitacoes.buscarParaAtualizar(30L)).thenReturn(Optional.of(pedido));

		assertThatThrownBy(() -> servico.aprovar(30L, null, COORDENADOR))
				.satisfies(erro -> conflito(erro, "PARTICIPANTE_JA_RETIRADO"));
	}

	// ---- Aprovar retirada

	@Test
	void aprovarRetiradaAplicaARetiradaComOMotivoDoParticipante() {
		Solicitacao pedido = Solicitacao.retirada(participante, "Mudança de cidade");
		prepararDecisao(pedido);

		var resposta = servico.aprovar(30L, null, COORDENADOR);

		ArgumentCaptor<RetiradaRequest> retirada = ArgumentCaptor.forClass(RetiradaRequest.class);
		verify(retiradas).retirar(eq(7L), retirada.capture(), eq(COORDENADOR));
		assertThat(retirada.getValue().motivo()).isEqualTo("Mudança de cidade");
		assertThat(resposta.status()).isEqualTo(StatusSolicitacao.APROVADA);
		verifyNoInteractions(visitas);
	}

	@Test
	void erroDaRetiradaDeixaOPedidoPendente() {
		Solicitacao pedido = Solicitacao.retirada(participante, "Mudança de cidade");
		when(solicitacoes.buscarParaAtualizar(30L)).thenReturn(Optional.of(pedido));
		when(retiradas.retirar(anyLong(), any(), anyLong())).thenThrow(new RegraNegocioException("ESTUDO_ENCERRADO",
				"Não é possível retirar participantes de um estudo encerrado", HttpStatus.CONFLICT));

		assertThatThrownBy(() -> servico.aprovar(30L, null, COORDENADOR))
				.satisfies(erro -> conflito(erro, "ESTUDO_ENCERRADO"));
		assertThat(pedido.isPendente()).isTrue();
	}

	// ---- Recusar e decisão única

	@Test
	void recusarGuardaAJustificativaSemMexerNaVisitaNemNaParticipacao() {
		Solicitacao pedido = pedidoDeReagendamento(LocalDate.now().plusDays(4));
		prepararDecisao(pedido);

		var resposta = servico.recusar(30L, new RecusaRequest("  Fora da janela do protocolo  "), COORDENADOR);

		assertThat(resposta.status()).isEqualTo(StatusSolicitacao.RECUSADA);
		assertThat(resposta.justificativa()).isEqualTo("Fora da janela do protocolo");
		verifyNoInteractions(visitas, retiradas);
	}

	@Test
	void pedidoJaDecididoNaoEDecididoDeNovo() {
		Solicitacao pedido = Solicitacao.retirada(participante, "Mudança de cidade");
		pedido.recusar(coordenador, "Você decidiu continuar");
		when(solicitacoes.buscarParaAtualizar(30L)).thenReturn(Optional.of(pedido));

		assertThatThrownBy(() -> servico.aprovar(30L, null, COORDENADOR))
				.satisfies(erro -> conflito(erro, "SOLICITACAO_JA_DECIDIDA"));
		assertThatThrownBy(() -> servico.recusar(30L, new RecusaRequest("De novo"), COORDENADOR))
				.satisfies(erro -> conflito(erro, "SOLICITACAO_JA_DECIDIDA"));
		verifyNoInteractions(retiradas);
	}

	@Test
	void pedidoInexistenteResponde404() {
		when(solicitacoes.buscarParaAtualizar(99L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> servico.recusar(99L, new RecusaRequest("Motivo"), COORDENADOR))
				.isInstanceOf(RecursoNaoEncontradoException.class);
	}

	@Test
	void sessaoDeUsuarioQueNaoExisteMaisResponde401() {
		Solicitacao pedido = pedidoDeReagendamento(LocalDate.now().plusDays(4));
		when(solicitacoes.buscarParaAtualizar(30L)).thenReturn(Optional.of(pedido));
		when(usuarios.findById(COORDENADOR)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> servico.recusar(30L, new RecusaRequest("Motivo"), COORDENADOR))
				.isInstanceOfSatisfying(RegraNegocioException.class,
						erro -> assertThat(erro.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED));
	}

	private Solicitacao pedidoDeReagendamento(LocalDate dataPedida) {
		return Solicitacao.reagendamento(visita, dataPedida, "Viagem a trabalho");
	}

	private void prepararDecisao(Solicitacao pedido) {
		when(solicitacoes.buscarParaAtualizar(30L)).thenReturn(Optional.of(pedido));
		when(usuarios.findById(COORDENADOR)).thenReturn(Optional.of(coordenador));
	}

	private static void conflito(Throwable erro, String codigo) {
		assertThat(erro).isInstanceOf(RegraNegocioException.class);
		RegraNegocioException regra = (RegraNegocioException) erro;
		assertThat(regra.getCodigo()).isEqualTo(codigo);
		assertThat(regra.getStatus()).isEqualTo(HttpStatus.CONFLICT);
	}

}
