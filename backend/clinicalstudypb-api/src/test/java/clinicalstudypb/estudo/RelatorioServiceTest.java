package clinicalstudypb.estudo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;

import clinicalstudypb.candidato.CandidatoRepository;
import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.estudo.dto.RelatorioResponse;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.VisitaRepository;

// RF22: as contas do relatório
class RelatorioServiceTest {

	private final EstudoService estudoService = mock(EstudoService.class);
	private final CandidatoRepository candidatos = mock(CandidatoRepository.class);
	private final VisitaRepository visitas = mock(VisitaRepository.class);
	private final RelatorioService servico = new RelatorioService(estudoService, candidatos, visitas);

	private RelatorioResponse gerar() {
		when(estudoService.buscar(1L)).thenReturn(mock(Estudo.class));
		return servico.gerar(1L);
	}

	@Test
	void somaOFunilECalculaATaxaDeComparecimento() {
		when(candidatos.countByEstudoIdAndStatus(1L, StatusCandidato.CADASTRADO)).thenReturn(2L);
		when(candidatos.countByEstudoIdAndStatus(1L, StatusCandidato.INCLUIDO)).thenReturn(3L);
		when(candidatos.countByEstudoIdAndStatus(1L, StatusCandidato.RETIRADO)).thenReturn(1L);
		when(visitas.countByParticipanteEstudoIdAndStatus(1L, StatusVisita.REALIZADA)).thenReturn(3L);
		when(visitas.countByParticipanteEstudoIdAndStatus(1L, StatusVisita.AUSENTE)).thenReturn(1L);

		RelatorioResponse relatorio = gerar();

		assertThat(relatorio.recrutamento().cadastrados()).isEqualTo(6);
		assertThat(relatorio.recrutamento().incluidos()).isEqualTo(3);
		assertThat(relatorio.taxaComparecimento()).isEqualTo(0.75);
		assertThat(relatorio.retiradas()).isEqualTo(List.of());
	}

	@Test
	void semComparecimentoRegistradoATaxaFicaNula() {
		assertThat(gerar().taxaComparecimento()).isNull();
	}

}
