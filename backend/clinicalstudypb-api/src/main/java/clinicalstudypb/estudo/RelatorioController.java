package clinicalstudypb.estudo;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import clinicalstudypb.estudo.dto.RelatorioResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

// RF22: os perfis vêm da regra GET /estudos/** do SecurityConfig: pesquisador, coordenador e administrador
@RestController
@Tag(name = "Relatório", description = "Relatório de recrutamento e acompanhamento do estudo")
public class RelatorioController {

	private final RelatorioService servico;

	public RelatorioController(RelatorioService servico) {
		this.servico = servico;
	}

	@GetMapping("/estudos/{id}/relatorio")
	@Operation(summary = "Relatório do estudo (RF22)",
			description = "Somente leitura. Funil de recrutamento, visitas por status e retiradas com o motivo.")
	public RelatorioResponse consultar(@PathVariable Long id) {
		return servico.gerar(id);
	}

}
