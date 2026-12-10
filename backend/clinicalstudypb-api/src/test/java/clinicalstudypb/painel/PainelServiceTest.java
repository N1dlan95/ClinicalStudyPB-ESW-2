package clinicalstudypb.painel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;

import clinicalstudypb.candidato.CandidatoRepository;
import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.config.erro.RecursoNaoEncontradoException;
import clinicalstudypb.estudo.EstadoEstudo;
import clinicalstudypb.estudo.Estudo;
import clinicalstudypb.estudo.EstudoRepository;
import clinicalstudypb.painel.dto.PainelResponse;
import clinicalstudypb.solicitacao.SolicitacaoRepository;
import clinicalstudypb.solicitacao.StatusSolicitacao;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.VisitaRepository;

class PainelServiceTest {

	private final EstudoRepository estudos = mock(EstudoRepository.class);
	private final CandidatoRepository candidatos = mock(CandidatoRepository.class);
	private final VisitaRepository visitas = mock(VisitaRepository.class);
	private final SolicitacaoRepository solicitacoes = mock(SolicitacaoRepository.class);
	private final PainelService servico = new PainelService(estudos, candidatos, visitas, solicitacoes);

	@Test
	void montaOPainelComTodosOsStatusEAsVagasDosIncluidos() {
		Estudo estudo = mock(Estudo.class);
		when(estudo.getId()).thenReturn(5L);
		when(estudo.getTitulo()).thenReturn("Estudo do painel");
		when(estudo.getEstado()).thenReturn(EstadoEstudo.EXECUCAO);
		when(estudo.getLimiteParticipantes()).thenReturn(10);
		when(estudos.findById(5L)).thenReturn(Optional.of(estudo));
		when(candidatos.countByEstudoIdAndStatus(eq(5L), any())).thenReturn(0L);
		when(candidatos.countByEstudoIdAndStatus(5L, StatusCandidato.INCLUIDO)).thenReturn(3L);
		when(candidatos.countByEstudoIdAndStatus(5L, StatusCandidato.RETIRADO)).thenReturn(1L);
		when(visitas.countByParticipanteEstudoIdAndStatus(5L, StatusVisita.AGENDADA)).thenReturn(4L);
		when(solicitacoes.countByParticipanteEstudoIdAndStatus(5L, StatusSolicitacao.PENDENTE)).thenReturn(2L);

		PainelResponse painel = servico.consultar(5L);

		assertThat(painel.estudo())
				.isEqualTo(new PainelResponse.EstudoResumo(5L, "Estudo do painel", EstadoEstudo.EXECUCAO));
		assertThat(painel.geradoEm()).isNotNull();
		assertThat(painel.candidatosPorStatus()).containsOnlyKeys(StatusCandidato.values())
				.containsEntry(StatusCandidato.INCLUIDO, 3L)
				.containsEntry(StatusCandidato.RETIRADO, 1L)
				.containsEntry(StatusCandidato.CADASTRADO, 0L);
		assertThat(painel.vagas()).isEqualTo(new PainelResponse.Vagas(3, 10));
		assertThat(painel.visitasPorStatus()).containsOnlyKeys(StatusVisita.values())
				.containsEntry(StatusVisita.AGENDADA, 4L)
				.containsEntry(StatusVisita.REALIZADA, 0L);
		assertThat(painel.solicitacoesPendentes()).isEqualTo(2);
	}

	@Test
	void estudoInexistenteNaoFazContagens() {
		when(estudos.findById(99L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> servico.consultar(99L)).isInstanceOf(RecursoNaoEncontradoException.class);
		verifyNoInteractions(candidatos, visitas, solicitacoes);
	}

}
