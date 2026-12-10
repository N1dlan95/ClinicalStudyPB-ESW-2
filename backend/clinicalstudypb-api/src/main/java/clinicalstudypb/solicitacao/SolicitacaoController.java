package clinicalstudypb.solicitacao;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import clinicalstudypb.solicitacao.dto.AprovacaoRequest;
import clinicalstudypb.solicitacao.dto.RecusaRequest;
import clinicalstudypb.solicitacao.dto.SolicitacaoResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

// RF19/RF20 (task 4341): rotas do coordenador para os pedidos dos participantes (só COORDENADOR, no SecurityConfig)
@RestController
@Tag(name = "Solicitações", description = "Pedidos de reagendamento e de retirada feitos pelo app")
public class SolicitacaoController {

	private final SolicitacaoService servico;

	public SolicitacaoController(SolicitacaoService servico) {
		this.servico = servico;
	}

	@GetMapping("/estudos/{estudoId}/solicitacoes")
	@Operation(summary = "Lista os pedidos dos participantes do estudo",
			description = "Mais recentes primeiro, com filtros opcionais de status e tipo. Perfil permitido COORDENADOR.")
	public List<SolicitacaoResponse> listar(@PathVariable Long estudoId,
			@RequestParam(required = false) StatusSolicitacao status,
			@RequestParam(required = false) TipoSolicitacao tipo) {
		return servico.listarDoEstudo(estudoId, status, tipo);
	}

	@PostMapping("/solicitacoes/{id}/aprovacao")
	@Operation(summary = "Aprova um pedido",
			description = "Reagendamento: marca a visita na data pedida, no mesmo horário (ou na dataHora informada), "
					+ "dentro da janela do protocolo. Retirada: aplica a retirada do RF16 (cancela as visitas agendadas "
					+ "e libera a vaga). Erros 409: SOLICITACAO_JA_DECIDIDA, VISITA_NAO_AGENDADA, "
					+ "PARTICIPANTE_JA_RETIRADO, PARTICIPANTE_NAO_INCLUIDO, ESTUDO_ENCERRADO.")
	public SolicitacaoResponse aprovar(@PathVariable Long id,
			@Valid @RequestBody(required = false) AprovacaoRequest dados, @AuthenticationPrincipal Jwt token) {
		return servico.aprovar(id, dados, usuarioDo(token));
	}

	@PostMapping("/solicitacoes/{id}/recusa")
	@Operation(summary = "Recusa um pedido",
			description = "A justificativa é obrigatória (até 500 caracteres) e aparece para o participante. "
					+ "Erro 409: SOLICITACAO_JA_DECIDIDA.")
	public SolicitacaoResponse recusar(@PathVariable Long id, @Valid @RequestBody RecusaRequest dados,
			@AuthenticationPrincipal Jwt token) {
		return servico.recusar(id, dados, usuarioDo(token));
	}

	private static Long usuarioDo(Jwt token) {
		return Long.valueOf(token.getSubject());
	}

}
