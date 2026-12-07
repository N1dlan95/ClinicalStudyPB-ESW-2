package clinicalstudypb.solicitacao.dto;

import java.time.LocalDateTime;

import jakarta.validation.constraints.Future;

// Corpo opcional da aprovação. No reagendamento, o coordenador pode marcar outra data e hora; sem ela, vale a
// data pedida pelo participante, no mesmo horário da visita. Na retirada, não é usado.
public record AprovacaoRequest(
		@Future(message = "A nova data e hora devem estar no futuro")
		LocalDateTime dataHora) {
}
