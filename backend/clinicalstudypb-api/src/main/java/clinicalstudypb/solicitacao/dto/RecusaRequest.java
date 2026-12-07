package clinicalstudypb.solicitacao.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// A recusa explica ao participante por que o pedido não foi aceito
public record RecusaRequest(
		@NotBlank(message = "Informe a justificativa da recusa")
		@Size(max = 500, message = "A justificativa deve ter no máximo 500 caracteres")
		String justificativa) {
}
