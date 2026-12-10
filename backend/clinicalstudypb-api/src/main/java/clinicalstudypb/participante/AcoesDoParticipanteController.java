package clinicalstudypb.participante;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import clinicalstudypb.candidato.dto.RetiradaRequest;
import clinicalstudypb.participante.dto.ReagendamentoRequest;
import clinicalstudypb.participante.dto.VisitaDoParticipanteResponse;
import clinicalstudypb.solicitacao.dto.SolicitacaoResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

// RF19/RF20: ações do participante no app. Ficam em /participantes/me, liberado só para PARTICIPANTE no
// SecurityConfig, e usam sempre o usuário do token.
@RestController
@RequestMapping("/participantes/me")
@Tag(name = "App do participante", description = "Estudos e visitas do participante logado")
public class AcoesDoParticipanteController {

	private final AcoesDoParticipanteService servico;

	public AcoesDoParticipanteController(AcoesDoParticipanteService servico) {
		this.servico = servico;
	}

	@PostMapping("/visitas/{id}/confirmacao")
	@Operation(summary = "Confirmar presença em uma visita",
			description = "Visita AGENDADA e futura do próprio participante, uma vez só (RF19). Erros 409: "
					+ "PRESENCA_JA_CONFIRMADA, VISITA_NAO_AGENDADA, VISITA_JA_PASSOU, PARTICIPANTE_NAO_INCLUIDO, "
					+ "ESTUDO_ENCERRADO. Visita de outra pessoa responde 404.")
	public VisitaDoParticipanteResponse confirmarPresenca(@PathVariable Long id, @AuthenticationPrincipal Jwt token) {
		return servico.confirmarPresenca(id, usuarioDo(token));
	}

	@PostMapping("/visitas/{id}/reagendamento")
	@ResponseStatus(HttpStatus.CREATED)
	@Operation(summary = "Pedir o reagendamento de uma visita",
			description = "Cria um pedido PENDENTE com a data desejada (futura e diferente da atual) e o motivo, "
					+ "para o coordenador decidir (RF19). Um pedido pendente por visita. Erros 409: "
					+ "SOLICITACAO_PENDENTE, VISITA_NAO_AGENDADA, VISITA_JA_PASSOU, PARTICIPANTE_NAO_INCLUIDO, "
					+ "ESTUDO_ENCERRADO. Visita de outra pessoa responde 404.")
	public SolicitacaoResponse pedirReagendamento(@PathVariable Long id, @Valid @RequestBody ReagendamentoRequest dados,
			@AuthenticationPrincipal Jwt token) {
		return servico.pedirReagendamento(id, dados, usuarioDo(token));
	}

	@PostMapping("/estudos/{estudoId}/retirada")
	@ResponseStatus(HttpStatus.CREATED)
	@Operation(summary = "Pedir a retirada de um estudo",
			description = "Cria um pedido de retirada PENDENTE com o motivo, para o coordenador decidir (RF20). "
					+ "A retirada só acontece quando o coordenador aprova. Um pedido pendente por participação. "
					+ "Erros 409: SOLICITACAO_PENDENTE, PARTICIPANTE_JA_RETIRADO, PARTICIPANTE_NAO_INCLUIDO, "
					+ "ESTUDO_ENCERRADO. Estudo em que a conta não participa responde 404.")
	public SolicitacaoResponse pedirRetirada(@PathVariable Long estudoId, @Valid @RequestBody RetiradaRequest dados,
			@AuthenticationPrincipal Jwt token) {
		return servico.pedirRetirada(estudoId, dados, usuarioDo(token));
	}

	@GetMapping("/solicitacoes")
	@Operation(summary = "Pedidos do participante logado",
			description = "Pedidos de reagendamento e de retirada de todas as participações do usuário do token, "
					+ "mais recentes primeiro, com a decisão do coordenador quando houver (RF19/RF20).")
	public List<SolicitacaoResponse> solicitacoes(@AuthenticationPrincipal Jwt token) {
		return servico.solicitacoes(usuarioDo(token));
	}

	private static Long usuarioDo(Jwt token) {
		return Long.valueOf(token.getSubject());
	}

}
