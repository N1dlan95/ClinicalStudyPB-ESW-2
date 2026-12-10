package clinicalstudypb.estudo;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import clinicalstudypb.estudo.dto.PainelResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

// RF21
@RestController
@RequestMapping("/estudos/{estudoId}/painel")
@Tag(name = "Painel", description = "Painel de acompanhamento do estudo")
public class PainelController {

    private final PainelService servico;

    public PainelController(PainelService servico) {
        this.servico = servico;
    }

    @GetMapping
    @Operation(summary = "Painel do estudo",
               description = "Retorna contagens de candidatos, participantes incluídos e visitas.")
    public PainelResponse painel(@PathVariable Long estudoId) {
        return servico.obter(estudoId);
    }
}