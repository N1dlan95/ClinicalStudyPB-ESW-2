package clinicalstudypb.visita.dto;

import java.time.LocalDateTime;

import clinicalstudypb.visita.SolicitacaoReagendamento;
import clinicalstudypb.visita.StatusSolicitacaoReagendamento;

public record SolicitacaoReagendamentoResumoResponse(
		Long id,
		String justificativa,
		StatusSolicitacaoReagendamento status,
		LocalDateTime criadoEm) {

	public static SolicitacaoReagendamentoResumoResponse de(SolicitacaoReagendamento s) {
		return new SolicitacaoReagendamentoResumoResponse(
				s.getId(),
				s.getJustificativa(),
				s.getStatus(),
				s.getCriadoEm());
	}
}
