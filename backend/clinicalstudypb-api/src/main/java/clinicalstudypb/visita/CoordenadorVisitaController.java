package clinicalstudypb.visita;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import clinicalstudypb.visita.dto.DecisaoReagendamentoRequest;
import clinicalstudypb.visita.dto.VisitaCoordenadorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

// Visão do coordenador na web: acompanhar confirmações de presença e decidir solicitações de reagendamento
@RestController
@Tag(name = "Visitas · Acompanhamento", description = "Confirmações de presença e solicitações de reagendamento dos participantes")
public class CoordenadorVisitaController {

	private final VisitaParticipanteService servico;

	public CoordenadorVisitaController(VisitaParticipanteService servico) {
		this.servico = servico;
	}

	@GetMapping("/estudos/{estudoId}/visitas")
	@Operation(summary = "Lista visitas do estudo com confirmações e reagendamentos", description = "Exibe ao coordenador as visitas agendadas, presenças confirmadas e pedidos de reagendamento pendentes.")
	public List<VisitaCoordenadorResponse> listarPorEstudo(@PathVariable Long estudoId) {
		return servico.listarVisitasDoEstudo(estudoId);
	}

	@PatchMapping("/solicitacoes-reagendamento/{solicitacaoId}")
	@Operation(summary = "Decide solicitação de reagendamento", description = "Aprova (remarcando a visita para a nova data/hora) ou recusa o pedido de reagendamento do participante.")
	public VisitaCoordenadorResponse decidirReagendamento(@PathVariable Long solicitacaoId,
			@RequestBody @Valid DecisaoReagendamentoRequest body,
			@AuthenticationPrincipal Jwt token) {
		return servico.decidirReagendamento(solicitacaoId, Long.valueOf(token.getSubject()), body);
	}

}
