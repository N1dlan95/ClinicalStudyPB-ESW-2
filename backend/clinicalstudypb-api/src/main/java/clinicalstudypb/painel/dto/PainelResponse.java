package clinicalstudypb.painel.dto;

import java.time.LocalDateTime;
import java.util.Map;

import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.estudo.EstadoEstudo;
import clinicalstudypb.visita.StatusVisita;

// RF21 (T-123): números do estudo. Os mapas trazem todos os status, com zero quando não há registro.
public record PainelResponse(EstudoResumo estudo, LocalDateTime geradoEm,
		Map<StatusCandidato, Long> candidatosPorStatus, Vagas vagas, Map<StatusVisita, Long> visitasPorStatus,
		long solicitacoesPendentes) {

	public record EstudoResumo(Long id, String titulo, EstadoEstudo estado) {
	}

	// ocupadas = participantes INCLUIDO; o retirado libera a vaga
	public record Vagas(long ocupadas, int limite) {
	}

}
