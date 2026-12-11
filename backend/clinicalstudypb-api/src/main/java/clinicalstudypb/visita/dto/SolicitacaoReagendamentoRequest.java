package clinicalstudypb.visita.dto;

import jakarta.validation.constraints.Size;

// RF19: corpo opcional enviado pelo participante ao solicitar reagendamento no app mobile
public record SolicitacaoReagendamentoRequest(
		@Size(max = 500, message = "A justificativa pode ter no máximo 500 caracteres")
		String justificativa) {
}
