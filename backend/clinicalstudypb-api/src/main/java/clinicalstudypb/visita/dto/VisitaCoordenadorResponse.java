package clinicalstudypb.visita.dto;

import java.time.LocalDateTime;

import clinicalstudypb.visita.SolicitacaoReagendamento;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.Visita;

// Visão do coordenador na web: visita agendada + confirmação de presença + reagendamento pendente
public record VisitaCoordenadorResponse(
		Long id,
		Long estudoId,
		Long participanteId,
		String participanteNome,
		String participanteEmail,
		Long visitaPrevistaId,
		String visitaPrevistaNome,
		LocalDateTime dataHora,
		String local,
		StatusVisita status,
		boolean presencaConfirmada,
		LocalDateTime presencaConfirmadaEm,
		SolicitacaoReagendamentoResumoResponse reagendamentoPendente) {

	public static VisitaCoordenadorResponse de(Visita visita, SolicitacaoReagendamento pendente) {
		return new VisitaCoordenadorResponse(
				visita.getId(),
				visita.getEstudo().getId(),
				visita.getCandidato().getId(),
				visita.getCandidato().getNome(),
				visita.getCandidato().getEmail(),
				visita.getVisitaPrevista().getId(),
				visita.getVisitaPrevista().getNome(),
				visita.getDataHora(),
				visita.getLocal(),
				visita.getStatus(),
				visita.isPresencaConfirmada(),
				visita.getPresencaConfirmadaEm(),
				pendente != null ? SolicitacaoReagendamentoResumoResponse.de(pendente) : null);
	}
}
