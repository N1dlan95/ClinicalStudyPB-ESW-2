package clinicalstudypb.estudo;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

// RF22
@RestController
@RequestMapping("/estudos/{estudoId}/relatorio")
@Tag(name = "Relatório", description = "Relatório CSV de recrutamento e acompanhamento")
public class RelatorioController {

    private final RelatorioService servico;

    public RelatorioController(RelatorioService servico) {
        this.servico = servico;
    }

    @GetMapping(produces = "text/csv")
    @Operation(summary = "Relatório do estudo",
               description = "Gera um CSV com candidatos e visitas do estudo.")
    public ResponseEntity<byte[]> relatorio(@PathVariable Long estudoId) {
        byte[] csv = servico.gerarCsv(estudoId);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=relatorio-estudo-" + estudoId + ".csv")
            .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
            .body(csv);
    }
}