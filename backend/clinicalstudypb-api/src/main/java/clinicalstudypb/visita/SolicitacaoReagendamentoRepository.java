package clinicalstudypb.visita;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SolicitacaoReagendamentoRepository extends JpaRepository<SolicitacaoReagendamento, Long> {

	List<SolicitacaoReagendamento> findByVisitaIdInAndStatusOrderByCriadoEmDesc(
			Collection<Long> visitaIds, StatusSolicitacaoReagendamento status);

	List<SolicitacaoReagendamento> findByVisitaIdAndStatus(Long visitaId, StatusSolicitacaoReagendamento status);

	@EntityGraph(attributePaths = { "visita", "visita.estudo", "visita.candidato", "visita.visitaPrevista" })
	Optional<SolicitacaoReagendamento> findDetalheById(Long id);

	@EntityGraph(attributePaths = { "visita", "visita.estudo", "visita.visitaPrevista" })
	List<SolicitacaoReagendamento> findByVisitaCandidatoUsuarioIdOrderByCriadoEmDesc(Long usuarioId);

}
