package clinicalstudypb.solicitacao;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SolicitacaoRepository extends JpaRepository<Solicitacao, Long> {

	// Lista do coordenador (T-117): já traz o participante, a visita e quem decidiu, usados na resposta
	@EntityGraph(attributePaths = { "participante", "participante.estudo", "visita", "visita.visitaPrevista",
			"decididaPor" })
	List<Solicitacao> findByParticipanteEstudoIdOrderByCriadoEmDesc(Long estudoId);

	// Acompanhamento do participante no app: os pedidos de todas as participações da conta
	@EntityGraph(attributePaths = { "participante", "participante.estudo", "visita", "visita.visitaPrevista",
			"decididaPor" })
	List<Solicitacao> findByParticipanteUsuarioIdOrderByCriadoEmDesc(Long usuarioId);

	// Regra de um pedido pendente por visita (RF19) e por participação (RF20)
	boolean existsByVisitaIdAndStatus(Long visitaId, StatusSolicitacao status);

	boolean existsByParticipanteIdAndTipoAndStatus(Long candidatoId, TipoSolicitacao tipo, StatusSolicitacao status);

}
