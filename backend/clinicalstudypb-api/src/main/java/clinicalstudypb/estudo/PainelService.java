package clinicalstudypb.estudo;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import clinicalstudypb.candidato.CandidatoRepository;
import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.estudo.dto.PainelResponse;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.VisitaRepository;

// RF21: contagens usadas pelo painel de acompanhamento de um estudo
@Service
public class PainelService {

    private final EstudoService estudoService;
    private final CandidatoRepository candidatos;
    private final VisitaRepository visitas;

    public PainelService(EstudoService estudoService, CandidatoRepository candidatos, VisitaRepository visitas) {
        this.estudoService = estudoService;
        this.candidatos = candidatos;
        this.visitas = visitas;
    }

    @Transactional(readOnly = true)
    public PainelResponse obter(Long estudoId) {
        estudoService.buscar(estudoId); // 404 se não existir
        return new PainelResponse(
            candidatos.countByEstudoId(estudoId),
            candidatos.countByEstudoIdAndStatus(estudoId, StatusCandidato.INCLUIDO),
            visitas.countByEstudoIdAndStatus(estudoId, StatusVisita.REALIZADA),
            visitas.countByEstudoIdAndStatus(estudoId, StatusVisita.AGENDADA)
        );
    }
}