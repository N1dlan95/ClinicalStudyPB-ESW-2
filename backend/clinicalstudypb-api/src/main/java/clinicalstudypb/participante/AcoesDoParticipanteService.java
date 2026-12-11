package clinicalstudypb.participante;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import clinicalstudypb.candidato.Candidato;
import clinicalstudypb.candidato.CandidatoRepository;
import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.candidato.dto.RetiradaRequest;
import clinicalstudypb.config.erro.RecursoNaoEncontradoException;
import clinicalstudypb.config.erro.RegraNegocioException;
import clinicalstudypb.config.erro.ValidacaoException;
import clinicalstudypb.participante.dto.ReagendamentoRequest;
import clinicalstudypb.participante.dto.VisitaDoParticipanteResponse;
import clinicalstudypb.solicitacao.Solicitacao;
import clinicalstudypb.solicitacao.SolicitacaoRepository;
import clinicalstudypb.solicitacao.StatusSolicitacao;
import clinicalstudypb.solicitacao.TipoSolicitacao;
import clinicalstudypb.solicitacao.dto.SolicitacaoResponse;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.Visita;
import clinicalstudypb.visita.VisitaRepository;

// RF19 e RF20 (tasks 4335 e 4339): o que o participante faz pelo app nas próprias visitas e participações.
// O usuário vem sempre do token; visita ou participação de outra pessoa responde como não encontrada, para não
// revelar que ela existe.
@Service
public class AcoesDoParticipanteService {

	private final VisitaRepository visitas;
	private final CandidatoRepository candidatos;
	private final SolicitacaoRepository solicitacoes;

	public AcoesDoParticipanteService(VisitaRepository visitas, CandidatoRepository candidatos,
			SolicitacaoRepository solicitacoes) {
		this.visitas = visitas;
		this.candidatos = candidatos;
		this.solicitacoes = solicitacoes;
	}

	// Confirma uma vez só, numa visita agendada que ainda não aconteceu
	@Transactional
	public VisitaDoParticipanteResponse confirmarPresenca(Long visitaId, Long usuarioId) {
		Visita visita = visitaDoParticipante(visitaId, usuarioId);
		validarVisitaAberta(visita);
		if (visita.getPresencaConfirmadaEm() != null) {
			throw conflito("PRESENCA_JA_CONFIRMADA", "A presença nesta visita já foi confirmada");
		}
		visita.confirmarPresenca();
		return VisitaDoParticipanteResponse.de(visita);
	}

	// O pedido fica PENDENTE até o coordenador decidir; só um pedido pendente por visita
	@Transactional
	public SolicitacaoResponse pedirReagendamento(Long visitaId, ReagendamentoRequest dados, Long usuarioId) {
		Visita visita = visitaDoParticipante(visitaId, usuarioId);
		validarVisitaAberta(visita);
		if (dados.dataSugerida().equals(visita.getDataHora().toLocalDate())) {
			throw new ValidacaoException("dataSugerida", "Escolha uma data diferente da data atual da visita");
		}
		if (solicitacoes.existsByVisitaIdAndStatus(visitaId, StatusSolicitacao.PENDENTE)) {
			throw conflito("SOLICITACAO_PENDENTE",
					"Já existe um pedido de reagendamento desta visita aguardando a decisão do coordenador");
		}
		Solicitacao pedido = Solicitacao.reagendamento(visita, dados.dataSugerida(), dados.motivo().trim());
		return SolicitacaoResponse.de(solicitacoes.save(pedido));
	}

	// RF20: o pedido fica PENDENTE até o coordenador decidir; só um pedido de retirada pendente por participação.
	// Quem decide e aplica a retirada (cancelar visitas e liberar a vaga) é o coordenador (task 4341).
	@Transactional
	public SolicitacaoResponse pedirRetirada(Long estudoId, RetiradaRequest dados, Long usuarioId) {
		Candidato participacao = candidatos.buscarParticipacaoParaAtualizar(estudoId, usuarioId)
				.orElseThrow(() -> new RecursoNaoEncontradoException("Participação não encontrada neste estudo"));
		if (participacao.getStatus() == StatusCandidato.RETIRADO) {
			throw conflito("PARTICIPANTE_JA_RETIRADO", "Você já foi retirado deste estudo");
		}
		validarParticipacaoAtiva(participacao);
		if (solicitacoes.existsByParticipanteIdAndTipoAndStatus(participacao.getId(), TipoSolicitacao.RETIRADA,
				StatusSolicitacao.PENDENTE)) {
			throw conflito("SOLICITACAO_PENDENTE",
					"Já existe um pedido de retirada deste estudo aguardando a decisão do coordenador");
		}
		Solicitacao pedido = Solicitacao.retirada(participacao, dados.motivo().trim());
		return SolicitacaoResponse.de(solicitacoes.save(pedido));
	}

	// Acompanhamento dos pedidos no app: os de todas as participações da conta, mais recentes primeiro
	@Transactional(readOnly = true)
	public List<SolicitacaoResponse> solicitacoes(Long usuarioId) {
		return solicitacoes.findByParticipanteUsuarioIdOrderByCriadoEmDesc(usuarioId).stream()
				.map(SolicitacaoResponse::de)
				.toList();
	}

	private Visita visitaDoParticipante(Long visitaId, Long usuarioId) {
		return visitas.buscarParaAtualizar(visitaId)
				.filter(visita -> pertenceA(visita, usuarioId))
				.orElseThrow(() -> new RecursoNaoEncontradoException("Visita não encontrada"));
	}

	private static boolean pertenceA(Visita visita, Long usuarioId) {
		var conta = visita.getParticipante().getUsuario();
		return conta != null && conta.getId().equals(usuarioId);
	}

	// Participação ativa, estudo aberto e visita agendada que ainda não aconteceu
	private static void validarVisitaAberta(Visita visita) {
		validarParticipacaoAtiva(visita.getParticipante());
		if (visita.getStatus() != StatusVisita.AGENDADA) {
			throw conflito("VISITA_NAO_AGENDADA", "Esta visita já foi " + visita.getStatus().name().toLowerCase()
					+ " e não pode mais ser alterada");
		}
		if (visita.getDataHora().isBefore(LocalDateTime.now())) {
			throw conflito("VISITA_JA_PASSOU", "A data e a hora desta visita já passaram");
		}
	}

	private static void validarParticipacaoAtiva(Candidato participacao) {
		if (participacao.getStatus() != StatusCandidato.INCLUIDO) {
			throw conflito("PARTICIPANTE_NAO_INCLUIDO", "Sua participação neste estudo não está ativa");
		}
		if (participacao.getEstudo().isEncerrado()) {
			throw conflito("ESTUDO_ENCERRADO", "Este estudo foi encerrado");
		}
	}

	private static RegraNegocioException conflito(String codigo, String mensagem) {
		return new RegraNegocioException(codigo, mensagem, HttpStatus.CONFLICT);
	}

}
