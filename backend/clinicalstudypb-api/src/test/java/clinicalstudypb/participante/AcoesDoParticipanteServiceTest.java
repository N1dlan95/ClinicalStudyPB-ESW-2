package clinicalstudypb.participante;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

import clinicalstudypb.candidato.Candidato;
import clinicalstudypb.candidato.CandidatoRepository;
import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.candidato.dto.RetiradaRequest;
import clinicalstudypb.config.erro.RecursoNaoEncontradoException;
import clinicalstudypb.config.erro.RegraNegocioException;
import clinicalstudypb.config.erro.ValidacaoException;
import clinicalstudypb.estudo.EstadoEstudo;
import clinicalstudypb.estudo.Estudo;
import clinicalstudypb.participante.dto.ReagendamentoRequest;
import clinicalstudypb.solicitacao.Solicitacao;
import clinicalstudypb.solicitacao.SolicitacaoRepository;
import clinicalstudypb.solicitacao.StatusSolicitacao;
import clinicalstudypb.solicitacao.TipoSolicitacao;
import clinicalstudypb.usuario.Perfil;
import clinicalstudypb.usuario.Usuario;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.Visita;
import clinicalstudypb.visita.VisitaRepository;
import clinicalstudypb.visitaprevista.VisitaPrevista;

// Tasks 4335 (RF19) e 4339 (RF20): confirmar presença, pedir reagendamento e pedir retirada pelo app
@ExtendWith(MockitoExtension.class)
class AcoesDoParticipanteServiceTest {

	private static final Long PAULA = 40L;
	private static final Long OUTRA_CONTA = 41L;

	@Mock
	private VisitaRepository visitas;

	@Mock
	private CandidatoRepository candidatos;

	@Mock
	private SolicitacaoRepository solicitacoes;

	private AcoesDoParticipanteService servico;

	private Estudo estudo;
	private Candidato participante;
	private Visita visita;

	@BeforeEach
	void configurar() {
		servico = new AcoesDoParticipanteService(visitas, candidatos, solicitacoes);
		Usuario pesquisadora = new Usuario("Ana Pesquisadora", "pesq@teste.com", null, Perfil.PESQUISADOR, "hash");
		Usuario conta = new Usuario("Paula Participante", "paula@teste.com", null, Perfil.PARTICIPANTE, "hash");
		ReflectionTestUtils.setField(conta, "id", PAULA);
		estudo = new Estudo("Estudo do Sono", "Objetivo", pesquisadora, LocalDate.of(2026, 1, 1), null, 10);
		ReflectionTestUtils.setField(estudo, "id", 3L);
		ReflectionTestUtils.setField(estudo, "estado", EstadoEstudo.EXECUCAO);
		participante = new Candidato(estudo, "Paula Participante", "paula@teste.com", null, LocalDate.of(1990, 5, 20));
		ReflectionTestUtils.setField(participante, "id", 7L);
		ReflectionTestUtils.setField(participante, "status", StatusCandidato.INCLUIDO);
		ReflectionTestUtils.setField(participante, "usuario", conta);
		VisitaPrevista prevista = new VisitaPrevista(estudo, 2, "Seguimento de 30 dias", 30, 3, null);
		visita = new Visita(participante, prevista, LocalDateTime.now().plusDays(3), "Consultório 1", pesquisadora);
		ReflectionTestUtils.setField(visita, "id", 12L);
	}

	// ---- Confirmar presença

	@Test
	void confirmaAPresencaNaVisitaDaPropriaConta() {
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));

		var resposta = servico.confirmarPresenca(12L, PAULA);

		assertThat(resposta.presencaConfirmadaEm()).isNotNull();
		assertThat(resposta.nome()).isEqualTo("Seguimento de 30 dias");
		assertThat(visita.getPresencaConfirmadaEm()).isNotNull();
	}

	@Test
	void naoConfirmaDuasVezes() {
		visita.confirmarPresenca();
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));

		assertThatThrownBy(() -> servico.confirmarPresenca(12L, PAULA)).satisfies(erro -> conflito(erro,
				"PRESENCA_JA_CONFIRMADA"));
	}

	@Test
	void visitaDeOutraContaRespondeComoNaoEncontrada() {
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));

		assertThatThrownBy(() -> servico.confirmarPresenca(12L, OUTRA_CONTA))
				.isInstanceOf(RecursoNaoEncontradoException.class);
		assertThat(visita.getPresencaConfirmadaEm()).isNull();
	}

	@Test
	void participacaoSemContaRespondeComoNaoEncontrada() {
		ReflectionTestUtils.setField(participante, "usuario", null);
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));

		assertThatThrownBy(() -> servico.confirmarPresenca(12L, PAULA))
				.isInstanceOf(RecursoNaoEncontradoException.class);
	}

	@Test
	void visitaInexistenteRespondeComoNaoEncontrada() {
		when(visitas.buscarParaAtualizar(99L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> servico.confirmarPresenca(99L, PAULA))
				.isInstanceOf(RecursoNaoEncontradoException.class);
	}

	@Test
	void visitaQueNaoEstaAgendadaNaoAceitaConfirmacao() {
		ReflectionTestUtils.setField(visita, "status", StatusVisita.CANCELADA);
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));

		assertThatThrownBy(() -> servico.confirmarPresenca(12L, PAULA)).satisfies(erro -> conflito(erro,
				"VISITA_NAO_AGENDADA"));
	}

	@Test
	void visitaQueJaPassouNaoAceitaConfirmacao() {
		ReflectionTestUtils.setField(visita, "dataHora", LocalDateTime.now().minusHours(1));
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));

		assertThatThrownBy(() -> servico.confirmarPresenca(12L, PAULA)).satisfies(erro -> conflito(erro,
				"VISITA_JA_PASSOU"));
	}

	@Test
	void participanteRetiradoNaoConfirma() {
		ReflectionTestUtils.setField(participante, "status", StatusCandidato.RETIRADO);
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));

		assertThatThrownBy(() -> servico.confirmarPresenca(12L, PAULA)).satisfies(erro -> conflito(erro,
				"PARTICIPANTE_NAO_INCLUIDO"));
	}

	@Test
	void estudoEncerradoNaoAceitaConfirmacao() {
		ReflectionTestUtils.setField(estudo, "estado", EstadoEstudo.ENCERRADO);
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));

		assertThatThrownBy(() -> servico.confirmarPresenca(12L, PAULA)).satisfies(erro -> conflito(erro,
				"ESTUDO_ENCERRADO"));
	}

	// ---- Pedir reagendamento

	@Test
	void pedidoDeReagendamentoFicaPendenteComADataEOMotivo() {
		LocalDate novaData = LocalDate.now().plusDays(5);
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));
		when(solicitacoes.save(any(Solicitacao.class))).thenAnswer(chamada -> chamada.getArgument(0));

		var resposta = servico.pedirReagendamento(12L, new ReagendamentoRequest(novaData, "  Viagem a trabalho  "),
				PAULA);

		assertThat(resposta.tipo()).isEqualTo(TipoSolicitacao.REAGENDAMENTO);
		assertThat(resposta.status()).isEqualTo(StatusSolicitacao.PENDENTE);
		assertThat(resposta.dataSugerida()).isEqualTo(novaData);
		assertThat(resposta.motivo()).isEqualTo("Viagem a trabalho");
		assertThat(resposta.participante().candidatoId()).isEqualTo(7L);
		assertThat(resposta.estudo().titulo()).isEqualTo("Estudo do Sono");
		assertThat(resposta.visita().id()).isEqualTo(12L);
		assertThat(resposta.visita().nome()).isEqualTo("Seguimento de 30 dias");
		assertThat(resposta.decididaPor()).isNull();
	}

	@Test
	void naoAceitaSegundoPedidoPendenteDaMesmaVisita() {
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));
		when(solicitacoes.existsByVisitaIdAndStatus(12L, StatusSolicitacao.PENDENTE)).thenReturn(true);

		assertThatThrownBy(() -> servico.pedirReagendamento(12L,
				new ReagendamentoRequest(LocalDate.now().plusDays(5), "Viagem"), PAULA))
				.satisfies(erro -> conflito(erro, "SOLICITACAO_PENDENTE"));
		verify(solicitacoes, never()).save(any());
	}

	@Test
	void dataPedidaIgualADaVisitaEhRecusada() {
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));

		assertThatThrownBy(() -> servico.pedirReagendamento(12L,
				new ReagendamentoRequest(visita.getDataHora().toLocalDate(), "Viagem"), PAULA))
				.isInstanceOf(ValidacaoException.class);
		verify(solicitacoes, never()).save(any());
	}

	@Test
	void reagendamentoTambemExigeVisitaAgendadaDaPropriaConta() {
		ReflectionTestUtils.setField(visita, "status", StatusVisita.REALIZADA);
		when(visitas.buscarParaAtualizar(12L)).thenReturn(Optional.of(visita));

		assertThatThrownBy(() -> servico.pedirReagendamento(12L,
				new ReagendamentoRequest(LocalDate.now().plusDays(5), "Viagem"), PAULA))
				.satisfies(erro -> conflito(erro, "VISITA_NAO_AGENDADA"));
		assertThatThrownBy(() -> servico.pedirReagendamento(12L,
				new ReagendamentoRequest(LocalDate.now().plusDays(5), "Viagem"), OUTRA_CONTA))
				.isInstanceOf(RecursoNaoEncontradoException.class);
	}

	// ---- Pedir retirada (RF20)

	@Test
	void pedidoDeRetiradaFicaPendenteSemMudarAParticipacao() {
		when(candidatos.buscarParticipacaoParaAtualizar(3L, PAULA)).thenReturn(Optional.of(participante));
		when(solicitacoes.save(any(Solicitacao.class))).thenAnswer(chamada -> chamada.getArgument(0));

		var resposta = servico.pedirRetirada(3L, new RetiradaRequest("  Mudança de cidade  "), PAULA);

		assertThat(resposta.tipo()).isEqualTo(TipoSolicitacao.RETIRADA);
		assertThat(resposta.status()).isEqualTo(StatusSolicitacao.PENDENTE);
		assertThat(resposta.motivo()).isEqualTo("Mudança de cidade");
		assertThat(resposta.visita()).isNull();
		assertThat(resposta.dataSugerida()).isNull();
		assertThat(resposta.estudo().id()).isEqualTo(3L);
		// A retirada só acontece quando o coordenador aprovar
		assertThat(participante.getStatus()).isEqualTo(StatusCandidato.INCLUIDO);
	}

	@Test
	void naoAceitaSegundoPedidoDeRetiradaPendente() {
		when(candidatos.buscarParticipacaoParaAtualizar(3L, PAULA)).thenReturn(Optional.of(participante));
		when(solicitacoes.existsByParticipanteIdAndTipoAndStatus(7L, TipoSolicitacao.RETIRADA,
				StatusSolicitacao.PENDENTE)).thenReturn(true);

		assertThatThrownBy(() -> servico.pedirRetirada(3L, new RetiradaRequest("Mudança de cidade"), PAULA))
				.satisfies(erro -> conflito(erro, "SOLICITACAO_PENDENTE"));
		verify(solicitacoes, never()).save(any());
	}

	@Test
	void participanteJaRetiradoNaoPedeDeNovo() {
		ReflectionTestUtils.setField(participante, "status", StatusCandidato.RETIRADO);
		when(candidatos.buscarParticipacaoParaAtualizar(3L, PAULA)).thenReturn(Optional.of(participante));

		assertThatThrownBy(() -> servico.pedirRetirada(3L, new RetiradaRequest("Mudança de cidade"), PAULA))
				.satisfies(erro -> conflito(erro, "PARTICIPANTE_JA_RETIRADO"));
	}

	@Test
	void retiradaDeEstudoEncerradoERecusada() {
		ReflectionTestUtils.setField(estudo, "estado", EstadoEstudo.ENCERRADO);
		when(candidatos.buscarParticipacaoParaAtualizar(3L, PAULA)).thenReturn(Optional.of(participante));

		assertThatThrownBy(() -> servico.pedirRetirada(3L, new RetiradaRequest("Mudança de cidade"), PAULA))
				.satisfies(erro -> conflito(erro, "ESTUDO_ENCERRADO"));
	}

	@Test
	void estudoEmQueAContaNaoParticipaRespondeComoNaoEncontrado() {
		when(candidatos.buscarParticipacaoParaAtualizar(3L, OUTRA_CONTA)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> servico.pedirRetirada(3L, new RetiradaRequest("Mudança de cidade"), OUTRA_CONTA))
				.isInstanceOf(RecursoNaoEncontradoException.class);
	}

	// ---- Acompanhar os pedidos

	@Test
	void listaOsPedidosDaPropriaConta() {
		Solicitacao pedido = Solicitacao.retirada(participante, "Mudança de cidade");
		when(solicitacoes.findByParticipanteUsuarioIdOrderByCriadoEmDesc(PAULA)).thenReturn(List.of(pedido));

		var lista = servico.solicitacoes(PAULA);

		assertThat(lista).singleElement().satisfies(item -> {
			assertThat(item.tipo()).isEqualTo(TipoSolicitacao.RETIRADA);
			assertThat(item.estudo().titulo()).isEqualTo("Estudo do Sono");
		});
	}

	private static void conflito(Throwable erro, String codigo) {
		assertThat(erro).isInstanceOf(RegraNegocioException.class);
		RegraNegocioException regra = (RegraNegocioException) erro;
		assertThat(regra.getCodigo()).isEqualTo(codigo);
		assertThat(regra.getStatus()).isEqualTo(HttpStatus.CONFLICT);
	}

}
