package clinicalstudypb.visita;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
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
import org.springframework.test.util.ReflectionTestUtils;

import clinicalstudypb.candidato.Candidato;
import clinicalstudypb.config.erro.RegraNegocioException;
import clinicalstudypb.estudo.Estudo;
import clinicalstudypb.estudo.EstudoRepository;
import clinicalstudypb.usuario.Perfil;
import clinicalstudypb.usuario.Usuario;
import clinicalstudypb.usuario.UsuarioRepository;
import clinicalstudypb.visita.dto.DecisaoReagendamentoRequest;
import clinicalstudypb.visita.dto.VisitaCoordenadorResponse;
import clinicalstudypb.visita.dto.VisitaParticipanteResponse;
import clinicalstudypb.visitaprevista.VisitaPrevista;

@ExtendWith(MockitoExtension.class)
class VisitaParticipanteServiceTest {

	@Mock
	private VisitaRepository visitas;

	@Mock
	private SolicitacaoReagendamentoRepository solicitacoes;

	@Mock
	private EstudoRepository estudos;

	@Mock
	private UsuarioRepository usuarios;

	private VisitaParticipanteService servico;
	private Visita visita;
	private Usuario coordenador;

	@BeforeEach
	void preparar() {
		servico = new VisitaParticipanteService(visitas, solicitacoes, estudos, usuarios);

		Usuario pesquisadora = new Usuario("Ana Pesquisadora", "ana@test", "P1", Perfil.PESQUISADOR, "hash");
		ReflectionTestUtils.setField(pesquisadora, "id", 2L);

		coordenador = new Usuario("Carlos Coordenador", "carlos@test", "C1", Perfil.COORDENADOR, "hash");
		ReflectionTestUtils.setField(coordenador, "id", 3L);

		Estudo estudo = new Estudo("Estudo Vacina A", "Objetivo", pesquisadora, LocalDate.of(2026, 11, 1), null, 30);
		ReflectionTestUtils.setField(estudo, "id", 1L);

		Candidato candidato = new Candidato(estudo, "Maria Souza", "maria@test", null, LocalDate.of(1990, 5, 10));
		ReflectionTestUtils.setField(candidato, "id", 10L);

		VisitaPrevista prevista = new VisitaPrevista(estudo, 1, "Visita de acompanhamento", 15, 2, null);
		ReflectionTestUtils.setField(prevista, "id", 100L);

		visita = new Visita(estudo, candidato, prevista, LocalDateTime.of(2026, 11, 20, 9, 0), "Sala 204");
		ReflectionTestUtils.setField(visita, "id", 500L);
	}

	@Test
	void participanteConfirmaPresencaNaVisitaAgendada() {
		when(visitas.findByIdAndCandidatoUsuarioId(500L, 42L)).thenReturn(Optional.of(visita));
		when(solicitacoes.findByVisitaIdAndStatus(500L, StatusSolicitacaoReagendamento.PENDENTE)).thenReturn(List.of());
		when(visitas.save(any(Visita.class))).thenAnswer(inv -> inv.getArgument(0));

		VisitaParticipanteResponse resposta = servico.confirmarPresenca(500L, 42L);

		assertThat(resposta.presencaConfirmada()).isTrue();
		assertThat(resposta.reagendamentoSolicitado()).isFalse();
		assertThat(visita.isPresencaConfirmada()).isTrue();
	}

	@Test
	void participanteSolicitaReagendamentoComJustificativaOpcionalELimpaConfirmacao() {
		visita.confirmarPresenca();
		when(visitas.findByIdAndCandidatoUsuarioId(500L, 42L)).thenReturn(Optional.of(visita));
		when(solicitacoes.findByVisitaIdAndStatus(500L, StatusSolicitacaoReagendamento.PENDENTE)).thenReturn(List.of());
		when(visitas.save(any(Visita.class))).thenAnswer(inv -> inv.getArgument(0));
		when(solicitacoes.save(any(SolicitacaoReagendamento.class))).thenAnswer(inv -> {
			SolicitacaoReagendamento s = inv.getArgument(0);
			ReflectionTestUtils.setField(s, "id", 700L);
			return s;
		});

		VisitaParticipanteResponse resposta = servico.solicitarReagendamento(
				500L, 42L, "  Tenho consulta médica no mesmo horário  ");

		assertThat(resposta.presencaConfirmada()).isFalse();
		assertThat(resposta.reagendamentoSolicitado()).isTrue();
		assertThat(resposta.justificativaReagendamento()).isEqualTo("Tenho consulta médica no mesmo horário");
	}

	@Test
	void coordenadorListaVisitasComConfirmacaoEReagendamentoPendente() {
		SolicitacaoReagendamento pendente = new SolicitacaoReagendamento(visita, "Viagem a trabalho");
		ReflectionTestUtils.setField(pendente, "id", 700L);

		when(estudos.existsById(1L)).thenReturn(true);
		when(visitas.findByEstudoIdOrderByDataHoraAsc(1L)).thenReturn(List.of(visita));
		when(solicitacoes.findByVisitaIdInAndStatusOrderByCriadoEmDesc(
				List.of(500L), StatusSolicitacaoReagendamento.PENDENTE)).thenReturn(List.of(pendente));

		List<VisitaCoordenadorResponse> lista = servico.listarVisitasDoEstudo(1L);

		assertThat(lista).hasSize(1);
		assertThat(lista.get(0).reagendamentoPendente()).isNotNull();
		assertThat(lista.get(0).reagendamentoPendente().justificativa()).isEqualTo("Viagem a trabalho");
	}

	@Test
	void coordenadorAprovaReagendamentoRemarcandoDataHora() {
		SolicitacaoReagendamento pendente = new SolicitacaoReagendamento(visita, "Consulta médica");
		ReflectionTestUtils.setField(pendente, "id", 700L);
		LocalDateTime novaData = LocalDateTime.of(2026, 11, 24, 14, 30);

		when(solicitacoes.findDetalheById(700L)).thenReturn(Optional.of(pendente));
		when(usuarios.findById(3L)).thenReturn(Optional.of(coordenador));
		when(visitas.save(any(Visita.class))).thenAnswer(inv -> inv.getArgument(0));
		when(solicitacoes.save(any(SolicitacaoReagendamento.class))).thenAnswer(inv -> inv.getArgument(0));

		VisitaCoordenadorResponse resposta = servico.decidirReagendamento(
				700L, 3L, new DecisaoReagendamentoRequest(StatusSolicitacaoReagendamento.APROVADA, novaData));

		assertThat(resposta.dataHora()).isEqualTo(novaData);
		assertThat(resposta.reagendamentoPendente()).isNull();
		assertThat(pendente.getStatus()).isEqualTo(StatusSolicitacaoReagendamento.APROVADA);
		verify(visitas).save(visita);
	}

	@Test
	void aprovarReagendamentoSemNovaDataLancaErro() {
		SolicitacaoReagendamento pendente = new SolicitacaoReagendamento(visita, "Motivo");
		ReflectionTestUtils.setField(pendente, "id", 700L);
		when(solicitacoes.findDetalheById(700L)).thenReturn(Optional.of(pendente));
		when(usuarios.findById(3L)).thenReturn(Optional.of(coordenador));

		assertThatThrownBy(() -> servico.decidirReagendamento(
				700L, 3L, new DecisaoReagendamentoRequest(StatusSolicitacaoReagendamento.APROVADA, null)))
				.isInstanceOf(RegraNegocioException.class)
				.hasMessageContaining("nova data e hora");
	}

	@Test
	void participanteListaSuasSolicitacoesDeReagendamento() {
		SolicitacaoReagendamento s = new SolicitacaoReagendamento(visita, "Imprevisto familiar");
		ReflectionTestUtils.setField(s, "id", 701L);
		ReflectionTestUtils.setField(s, "criadoEm", LocalDateTime.of(2026, 11, 18, 10, 0));
		when(solicitacoes.findByVisitaCandidatoUsuarioIdOrderByCriadoEmDesc(42L)).thenReturn(List.of(s));

		var lista = servico.listarSolicitacoesDoParticipante(42L);

		assertThat(lista).hasSize(1);
		assertThat(lista.get(0).visitaNome()).isEqualTo("Visita de acompanhamento");
		assertThat(lista.get(0).justificativa()).isEqualTo("Imprevisto familiar");
		assertThat(lista.get(0).status()).isEqualTo(StatusSolicitacaoReagendamento.PENDENTE);
	}

}
