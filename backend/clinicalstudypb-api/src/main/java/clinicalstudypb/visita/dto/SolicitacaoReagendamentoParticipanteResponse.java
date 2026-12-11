package clinicalstudypb.visita.dto;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import clinicalstudypb.visita.SolicitacaoReagendamento;
import clinicalstudypb.visita.StatusSolicitacaoReagendamento;
import clinicalstudypb.visita.Visita;

// Contrato consumido pelo app mobile para o participante acompanhar suas solicitações de reagendamento
public record SolicitacaoReagendamentoParticipanteResponse(
		Long id,
		Long visitaId,
		Long estudoId,
		String estudoTitulo,
		String visitaNome,
		String dataHoraVisita,
		String justificativa,
		StatusSolicitacaoReagendamento status,
		String criadoEm,
		String decididoEm) {

	private static final DateTimeFormatter FORMATO_ISO_MINUTO = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm");

	public static SolicitacaoReagendamentoParticipanteResponse de(SolicitacaoReagendamento s) {
		Visita v = s.getVisita();
		return new SolicitacaoReagendamentoParticipanteResponse(
				s.getId(),
				v.getId(),
				v.getEstudo().getId(),
				v.getEstudo().getTitulo(),
				v.getVisitaPrevista().getNome(),
				formatar(v.getDataHora()),
				s.getJustificativa(),
				s.getStatus(),
				formatar(s.getCriadoEm()),
				formatar(s.getDecididoEm()));
	}

	private static String formatar(LocalDateTime dt) {
		return dt != null ? dt.format(FORMATO_ISO_MINUTO) : null;
	}
}
