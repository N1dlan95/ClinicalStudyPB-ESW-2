package clinicalstudypb.visita.dto;

import java.time.LocalDateTime;

import clinicalstudypb.visita.StatusSolicitacaoReagendamento;
import jakarta.validation.constraints.NotNull;

// Decisão do coordenador sobre um pedido de reagendamento do participante (APROVADA ou RECUSADA)
public record DecisaoReagendamentoRequest(
		@NotNull(message = "Informe a decisão (APROVADA ou RECUSADA)")
		StatusSolicitacaoReagendamento decisao,
		LocalDateTime novaDataHora) {
}
