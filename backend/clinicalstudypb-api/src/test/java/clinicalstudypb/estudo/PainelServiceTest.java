package clinicalstudypb.estudo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import clinicalstudypb.candidato.CandidatoRepository;
import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.estudo.dto.PainelResponse;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.VisitaRepository;

class PainelServiceTest {

    private EstudoService estudoService;
    private CandidatoRepository candidatos;
    private VisitaRepository visitas;
    private PainelService service;

    @BeforeEach
    void setup() {
        estudoService = mock(EstudoService.class);
        candidatos = mock(CandidatoRepository.class);
        visitas = mock(VisitaRepository.class);
        service = new PainelService(estudoService, candidatos, visitas);
    }

    @Test
    void retornaContagensDoEstudo() {
        Long estudoId = 1L;
        when(estudoService.buscar(estudoId)).thenReturn(mock(Estudo.class));
        when(candidatos.countByEstudoId(estudoId)).thenReturn(10L);
        when(candidatos.countByEstudoIdAndStatus(estudoId, StatusCandidato.INCLUIDO)).thenReturn(5L);
        when(visitas.countByEstudoIdAndStatus(estudoId, StatusVisita.REALIZADA)).thenReturn(20L);
        when(visitas.countByEstudoIdAndStatus(estudoId, StatusVisita.AGENDADA)).thenReturn(8L);

        PainelResponse r = service.obter(estudoId);

        assertThat(r.totalCandidatos()).isEqualTo(10L);
        assertThat(r.participantesIncluidos()).isEqualTo(5L);
        assertThat(r.visitasRealizadas()).isEqualTo(20L);
        assertThat(r.visitasPendentes()).isEqualTo(8L);
        verify(estudoService).buscar(estudoId);
    }
}