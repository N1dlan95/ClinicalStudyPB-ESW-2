package clinicalstudypb.participante.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// RF19: pedido de nova data para uma visita agendada. O coordenador decide (e confere a janela do protocolo).
public record ReagendamentoRequest(
		@NotNull(message = "Informe a data desejada")
		@Future(message = "A data desejada deve ser depois de hoje")
		LocalDate dataSugerida,
		@NotBlank(message = "Informe o motivo do pedido")
		@Size(max = 500, message = "O motivo deve ter no máximo 500 caracteres")
		String motivo) {
}
