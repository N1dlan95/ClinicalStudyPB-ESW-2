package clinicalstudypb.solicitacao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.junit.jupiter.api.Test;

import clinicalstudypb.candidato.Candidato;
import clinicalstudypb.usuario.Usuario;
import clinicalstudypb.visita.Visita;
import clinicalstudypb.visitaprevista.VisitaPrevista;

// Task 4334: regras da entidade (as validações de negócio ficam nos services das tasks 4335, 4339 e 4341)
class SolicitacaoTest {

	private final Candidato participante = mock(Candidato.class);
	private final Usuario coordenador = mock(Usuario.class);
	private final Visita visita = new Visita(participante, mock(VisitaPrevista.class),
			LocalDateTime.of(2026, 12, 10, 9, 0), "Consultório 1", coordenador);

	@Test
	void reagendamentoNasceComOParticipanteDaVisitaEPendente() {
		LocalDate data = LocalDate.of(2026, 12, 12);

		Solicitacao pedido = Solicitacao.reagendamento(visita, data, "Viagem a trabalho");

		assertThat(pedido.getTipo()).isEqualTo(TipoSolicitacao.REAGENDAMENTO);
		assertThat(pedido.getParticipante()).isSameAs(participante);
		assertThat(pedido.getVisita()).isSameAs(visita);
		assertThat(pedido.getDataSugerida()).isEqualTo(data);
		assertThat(pedido.getMotivo()).isEqualTo("Viagem a trabalho");
		assertThat(pedido.getStatus()).isEqualTo(StatusSolicitacao.PENDENTE);
		assertThat(pedido.isPendente()).isTrue();
		assertThat(pedido.getDecididaPor()).isNull();
		assertThat(pedido.getDecididaEm()).isNull();
		assertThat(pedido.getJustificativa()).isNull();
	}

	@Test
	void retiradaNaoTemVisitaNemData() {
		Solicitacao pedido = Solicitacao.retirada(participante, "Mudança de cidade");

		assertThat(pedido.getTipo()).isEqualTo(TipoSolicitacao.RETIRADA);
		assertThat(pedido.getParticipante()).isSameAs(participante);
		assertThat(pedido.getVisita()).isNull();
		assertThat(pedido.getDataSugerida()).isNull();
		assertThat(pedido.isPendente()).isTrue();
	}

	@Test
	void aprovarGuardaQuemDecidiuEQuandoSemJustificativa() {
		Solicitacao pedido = Solicitacao.retirada(participante, "Mudança de cidade");

		pedido.aprovar(coordenador);

		assertThat(pedido.getStatus()).isEqualTo(StatusSolicitacao.APROVADA);
		assertThat(pedido.isPendente()).isFalse();
		assertThat(pedido.getDecididaPor()).isSameAs(coordenador);
		assertThat(pedido.getDecididaEm()).isNotNull();
		assertThat(pedido.getJustificativa()).isNull();
	}

	@Test
	void recusarGuardaAJustificativa() {
		Solicitacao pedido = Solicitacao.reagendamento(visita, LocalDate.of(2026, 12, 20), "Prefiro outra semana");

		pedido.recusar(coordenador, "Fora da janela do protocolo");

		assertThat(pedido.getStatus()).isEqualTo(StatusSolicitacao.RECUSADA);
		assertThat(pedido.getDecididaPor()).isSameAs(coordenador);
		assertThat(pedido.getDecididaEm()).isNotNull();
		assertThat(pedido.getJustificativa()).isEqualTo("Fora da janela do protocolo");
	}

	@Test
	void datasDeCriacaoEAtualizacaoSaoPreenchidasAoGravar() {
		Solicitacao pedido = Solicitacao.retirada(participante, "Mudança de cidade");

		pedido.aoCriar();
		assertThat(pedido.getCriadoEm()).isNotNull();
		assertThat(pedido.getAtualizadoEm()).isEqualTo(pedido.getCriadoEm());

		pedido.aoAtualizar();
		assertThat(pedido.getAtualizadoEm()).isAfterOrEqualTo(pedido.getCriadoEm());
	}

	@Test
	void visitaGuardaAConfirmacaoDePresenca() {
		assertThat(visita.getPresencaConfirmadaEm()).isNull();

		visita.confirmarPresenca();

		assertThat(visita.getPresencaConfirmadaEm()).isNotNull();
	}

}
