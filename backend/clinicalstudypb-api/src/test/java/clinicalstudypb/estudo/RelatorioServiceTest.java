package clinicalstudypb.estudo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;

import clinicalstudypb.candidato.Candidato;
import clinicalstudypb.candidato.CandidatoRepository;
import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.Visita;
import clinicalstudypb.visita.VisitaRepository;
import clinicalstudypb.visitaprevista.VisitaPrevista;

class RelatorioServiceTest {

    private CandidatoRepository candidatos;
    private VisitaRepository visitas;
    private RelatorioService service;

    @BeforeEach
    void setup() {
        EstudoService estudoService = mock(EstudoService.class);
        candidatos = mock(CandidatoRepository.class);
        visitas = mock(VisitaRepository.class);
        service = new RelatorioService(estudoService, candidatos, visitas);
        when(estudoService.buscar(any())).thenReturn(mock(Estudo.class));
    }

    @Test
    void geraCsvComSecoesCandidatoEVisita() {
        Candidato c = mock(Candidato.class);
        when(c.getNome()).thenReturn("Maria");
        when(c.getEmail()).thenReturn("maria@example.com");
        when(c.getStatus()).thenReturn(StatusCandidato.INCLUIDO);
        when(c.getDataInclusao()).thenReturn(LocalDate.of(2026, 11, 1));
        when(candidatos.findByEstudoId(eq(1L), any())).thenReturn(new PageImpl<>(List.of(c)));
        when(visitas.buscarDoEstudo(eq(1L), any(), any(), any())).thenReturn(List.of());

        String csv = new String(service.gerarCsv(1L), StandardCharsets.UTF_8);
        assertThat(csv).contains("Candidato;Maria;maria@example.com;INCLUIDO;2026-11-01");
    }

    @Test
    void neutralizaFormulaNoNomeDoCandidato() {
        Candidato c = mock(Candidato.class);
        when(c.getNome()).thenReturn("=SUM(A1)");
        when(c.getEmail()).thenReturn("x@y.com");
        when(c.getStatus()).thenReturn(StatusCandidato.CADASTRADO);
        when(c.getDataInclusao()).thenReturn(null);
        when(candidatos.findByEstudoId(eq(1L), any())).thenReturn(new PageImpl<>(List.of(c)));
        when(visitas.buscarDoEstudo(eq(1L), any(), any(), any())).thenReturn(List.of());

        String csv = new String(service.gerarCsv(1L), StandardCharsets.UTF_8);
        assertThat(csv).contains("'=SUM(A1)");
    }

    @Test
    void geraLinhaDeVisita() {
        Candidato c = mock(Candidato.class);
        when(c.getNome()).thenReturn("Joao");
        when(c.getEmail()).thenReturn("j@x.com");
        when(c.getStatus()).thenReturn(StatusCandidato.INCLUIDO);
        when(c.getDataInclusao()).thenReturn(null);
        when(candidatos.findByEstudoId(eq(1L), any())).thenReturn(new PageImpl<>(List.of(c)));

        VisitaPrevista vp = mock(VisitaPrevista.class);
        when(vp.getNome()).thenReturn("Consulta inicial");
        Visita v = mock(Visita.class);
        when(v.getParticipante()).thenReturn(c);
        when(v.getVisitaPrevista()).thenReturn(vp);
        when(v.getStatus()).thenReturn(StatusVisita.AGENDADA);
        when(v.getDataHora()).thenReturn(LocalDateTime.of(2026, 12, 1, 10, 0));
        when(visitas.buscarDoEstudo(eq(1L), any(), any(), any())).thenReturn(List.of(v));

        String csv = new String(service.gerarCsv(1L), StandardCharsets.UTF_8);
        assertThat(csv).contains("Visita;Joao;Consulta inicial;AGENDADA;2026-12-01T10:00");
    }
}