package clinicalstudypb.visita;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VisitaRepository extends JpaRepository<Visita, Long> {

	@EntityGraph(attributePaths = { "estudo", "candidato", "visitaPrevista" })
	List<Visita> findByEstudoIdOrderByDataHoraAsc(Long estudoId);

	@EntityGraph(attributePaths = { "estudo", "candidato", "visitaPrevista" })
	List<Visita> findByCandidatoUsuarioIdOrderByDataHoraAsc(Long usuarioId);

	@EntityGraph(attributePaths = { "estudo", "candidato", "visitaPrevista" })
	Optional<Visita> findByIdAndCandidatoUsuarioId(Long id, Long usuarioId);

}
