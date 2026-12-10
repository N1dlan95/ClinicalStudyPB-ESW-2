package clinicalstudypb.estudo;

import java.nio.charset.StandardCharsets;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import clinicalstudypb.candidato.Candidato;
import clinicalstudypb.candidato.CandidatoRepository;
import clinicalstudypb.visita.Visita;
import clinicalstudypb.visita.VisitaRepository;

// RF22
@Service
public class RelatorioService {

    private final EstudoService estudoService;
    private final CandidatoRepository candidatos;
    private final VisitaRepository visitas;

    public RelatorioService(EstudoService estudoService, CandidatoRepository candidatos, VisitaRepository visitas) {
        this.estudoService = estudoService;
        this.candidatos = candidatos;
        this.visitas = visitas;
    }

    @Transactional(readOnly = true)
    public byte[] gerarCsv(Long estudoId) {
        estudoService.buscar(estudoId);
        StringBuilder sb = new StringBuilder();
        sb.append("Tipo;Nome;EmailOuVisita;Status;DataOuDetalhe\n");

        List<Candidato> lista = candidatos.findByEstudoId(estudoId, Pageable.unpaged()).getContent();
        for (Candidato c : lista) {
            sb.append("Candidato;")
              .append(neutralizar(c.getNome())).append(';')
              .append(neutralizar(c.getEmail())).append(';')
              .append(c.getStatus()).append(';')
              .append(c.getDataInclusao() != null ? c.getDataInclusao() : "").append('\n');
        }

        List<Visita> listaVisitas = visitas.buscarDoEstudo(estudoId, null, null, null);
        for (Visita v : listaVisitas) {
            sb.append("Visita;")
              .append(neutralizar(v.getParticipante().getNome())).append(';')
              .append(neutralizar(v.getVisitaPrevista().getNome())).append(';')
              .append(v.getStatus()).append(';')
              .append(v.getDataHora()).append('\n');
        }

        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    static String neutralizar(String valor) {
        if (valor == null || valor.isEmpty()) return "";
        char p = valor.charAt(0);
        if (p == '=' || p == '+' || p == '-' || p == '@') return "'" + valor;
        return valor;
    }
}