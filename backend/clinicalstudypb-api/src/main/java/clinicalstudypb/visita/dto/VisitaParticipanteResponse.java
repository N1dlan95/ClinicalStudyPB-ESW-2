package clinicalstudypb.visita.dto;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import clinicalstudypb.visita.SolicitacaoReagendamento;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.Visita;

// Contrato consumido pelo app mobile (mobile/src/features/participante/types.ts -> Visita)
public record VisitaParticipanteResponse(
		Long id,
		Long estudoId,
		String estudoTitulo,
		String nome,
		String dataHora,
		String local,
		StatusVisita status,
		boolean presencaConfirmada,
		boolean reagendamentoSolicitado,
		String justificativaReagendamento) {

	private static final DateTimeFormatter FORMATO_ISO_MINUTO = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm");

	public static VisitaParticipanteResponse de(Visita visita, SolicitacaoReagendamento pendente) {
		LocalDateTime dt = visita.getDataHora();
		return new VisitaParticipanteResponse(
				visita.getId(),
				visita.getEstudo().getId(),
				visita.getEstudo().getTitulo(),
				visita.getVisitaPrevista().getNome(),
				dt != null ? dt.format(FORMATO_ISO_MINUTO) : null,
				visita.getLocal() != null ? visita.getLocal() : "",
				visita.getStatus(),
				visita.isPresencaConfirmada(),
				pendente != null,
				pendente != null ? pendente.getJustificativa() : null);
	}
}
