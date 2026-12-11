package clinicalstudypb.visita;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import clinicalstudypb.visita.dto.SolicitacaoReagendamentoParticipanteResponse;
import clinicalstudypb.visita.dto.SolicitacaoReagendamentoRequest;
import clinicalstudypb.visita.dto.VisitaParticipanteResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

// RF18 e RF19: rotas consumidas pelo aplicativo mobile do participante
@RestController
@RequestMapping("/participante/visitas")
@Tag(name = "Participante · Visitas", description = "Consulta de visitas, confirmação de presença e pedido de reagendamento (Mobile)")
public class ParticipanteVisitaController {

	private final VisitaParticipanteService servico;

	public ParticipanteVisitaController(VisitaParticipanteService servico) {
		this.servico = servico;
	}

	@GetMapping
	@Operation(summary = "Lista visitas do participante", description = "Retorna próximas visitas e histórico do participante autenticado.")
	public List<VisitaParticipanteResponse> listar(@AuthenticationPrincipal Jwt token) {
		return servico.listarVisitasDoParticipante(Long.valueOf(token.getSubject()));
	}

	@GetMapping("/reagendamentos")
	@Operation(summary = "Lista solicitações de reagendamento do participante", description = "Retorna os pedidos de reagendamento enviados pelo participante com status e justificativa.")
	public List<SolicitacaoReagendamentoParticipanteResponse> listarReagendamentos(
			@AuthenticationPrincipal Jwt token) {
		return servico.listarSolicitacoesDoParticipante(Long.valueOf(token.getSubject()));
	}

	@PostMapping("/{visitaId}/confirmacao")
	@Operation(summary = "Confirma presença na visita", description = "Marca a presença prevista do participante como confirmada.")
	public VisitaParticipanteResponse confirmarPresenca(@PathVariable Long visitaId,
			@AuthenticationPrincipal Jwt token) {
		return servico.confirmarPresenca(visitaId, Long.valueOf(token.getSubject()));
	}

	@PostMapping("/{visitaId}/reagendamento")
	@Operation(summary = "Solicita reagendamento da visita", description = "Registra solicitação de reagendamento (com justificativa opcional) visível para o coordenador.")
	public VisitaParticipanteResponse solicitarReagendamento(@PathVariable Long visitaId,
			@RequestBody(required = false) @Valid SolicitacaoReagendamentoRequest body,
			@AuthenticationPrincipal Jwt token) {
		String justificativa = body != null ? body.justificativa() : null;
		return servico.solicitarReagendamento(visitaId, Long.valueOf(token.getSubject()), justificativa);
	}

}
