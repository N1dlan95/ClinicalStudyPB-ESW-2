package clinicalstudypb.solicitacao;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface SolicitacaoRepository extends JpaRepository<Solicitacao, Long> {

	// Lista do coordenador (T-117): já traz o participante, a visita e quem decidiu, usados na resposta
	@EntityGraph(attributePaths = { "participante", "participante.estudo", "visita", "visita.visitaPrevista",
			"decididaPor" })
	List<Solicitacao> findByParticipanteEstudoIdOrderByCriadoEmDesc(Long estudoId);

	// Acompanhamento do participante no app: os pedidos de todas as participações da conta
	@EntityGraph(attributePaths = { "participante", "participante.estudo", "visita", "visita.visitaPrevista",
			"decididaPor" })
	List<Solicitacao> findByParticipanteUsuarioIdOrderByCriadoEmDesc(Long usuarioId);

	// Decisão do coordenador (T-117): trava o pedido até o fim da transação, para duas decisões não passarem juntas
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select s from Solicitacao s where s.id = :id")
	Optional<Solicitacao> buscarParaAtualizar(@Param("id") Long id);

	// Regra de um pedido pendente por visita (RF19) e por participação (RF20)
	boolean existsByVisitaIdAndStatus(Long visitaId, StatusSolicitacao status);

	boolean existsByParticipanteIdAndTipoAndStatus(Long candidatoId, TipoSolicitacao tipo, StatusSolicitacao status);

	// RF21 (T-123): pedidos do estudo aguardando decisão, para o painel
	long countByParticipanteEstudoIdAndStatus(Long estudoId, StatusSolicitacao status);

}
