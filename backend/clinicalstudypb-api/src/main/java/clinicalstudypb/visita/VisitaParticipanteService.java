package clinicalstudypb.visita;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import clinicalstudypb.config.erro.RecursoNaoEncontradoException;
import clinicalstudypb.config.erro.RegraNegocioException;
import clinicalstudypb.estudo.EstudoRepository;
import clinicalstudypb.usuario.Usuario;
import clinicalstudypb.usuario.UsuarioRepository;
import clinicalstudypb.visita.dto.DecisaoReagendamentoRequest;
import clinicalstudypb.visita.dto.SolicitacaoReagendamentoParticipanteResponse;
import clinicalstudypb.visita.dto.VisitaCoordenadorResponse;
import clinicalstudypb.visita.dto.VisitaParticipanteResponse;

@Service
public class VisitaParticipanteService {

	private final VisitaRepository visitas;
	private final SolicitacaoReagendamentoRepository solicitacoes;
	private final EstudoRepository estudos;
	private final UsuarioRepository usuarios;

	public VisitaParticipanteService(VisitaRepository visitas, SolicitacaoReagendamentoRepository solicitacoes,
			EstudoRepository estudos, UsuarioRepository usuarios) {
		this.visitas = visitas;
		this.solicitacoes = solicitacoes;
		this.estudos = estudos;
		this.usuarios = usuarios;
	}

	// RF18: participante lista suas visitas (próximas e histórico)
	@Transactional(readOnly = true)
	public List<VisitaParticipanteResponse> listarVisitasDoParticipante(Long usuarioId) {
		List<Visita> lista = visitas.findByCandidatoUsuarioIdOrderByDataHoraAsc(usuarioId);
		Map<Long, SolicitacaoReagendamento> pendentes = mapearPendentes(lista);
		return lista.stream()
				.map(v -> VisitaParticipanteResponse.de(v, pendentes.get(v.getId())))
				.toList();
	}

	// RF19: participante confirma presença prevista em uma visita agendada
	@Transactional
	public VisitaParticipanteResponse confirmarPresenca(Long visitaId, Long usuarioId) {
		Visita visita = buscarVisitaDoParticipante(visitaId, usuarioId);
		exigirStatusAgendada(visita);

		visita.confirmarPresenca();
		// Se havia solicitação pendente de reagendamento, encerra como recusada pelo próprio participante
		List<SolicitacaoReagendamento> abertas = solicitacoes.findByVisitaIdAndStatus(
				visita.getId(), StatusSolicitacaoReagendamento.PENDENTE);
		if (!abertas.isEmpty()) {
			solicitacoes.deleteAll(abertas);
		}
		visitas.save(visita);
		return VisitaParticipanteResponse.de(visita, null);
	}

	// RF19: participante solicita reagendamento (justificativa opcional)
	@Transactional
	public VisitaParticipanteResponse solicitarReagendamento(Long visitaId, Long usuarioId, String justificativa) {
		Visita visita = buscarVisitaDoParticipante(visitaId, usuarioId);
		exigirStatusAgendada(visita);

		visita.limparConfirmacaoPresenca();
		visitas.save(visita);

		// Substitui eventual pedido pendente anterior para manter um único pedido ativo por visita
		List<SolicitacaoReagendamento> abertas = solicitacoes.findByVisitaIdAndStatus(
				visita.getId(), StatusSolicitacaoReagendamento.PENDENTE);
		if (!abertas.isEmpty()) {
			solicitacoes.deleteAll(abertas);
		}

		String textoLimpo = justificativa != null && !justificativa.isBlank() ? justificativa.trim() : null;
		SolicitacaoReagendamento nova = solicitacoes.save(new SolicitacaoReagendamento(visita, textoLimpo));
		return VisitaParticipanteResponse.de(visita, nova);
	}

	// RF19: participante acompanha o status (PENDENTE, APROVADA, RECUSADA) de suas solicitações de reagendamento
	@Transactional(readOnly = true)
	public List<SolicitacaoReagendamentoParticipanteResponse> listarSolicitacoesDoParticipante(Long usuarioId) {
		return solicitacoes.findByVisitaCandidatoUsuarioIdOrderByCriadoEmDesc(usuarioId).stream()
				.map(SolicitacaoReagendamentoParticipanteResponse::de)
				.toList();
	}

	// Web (Coordenador): lista visitas do estudo com confirmação de presença e reagendamento pendente
	@Transactional(readOnly = true)
	public List<VisitaCoordenadorResponse> listarVisitasDoEstudo(Long estudoId) {
		if (!estudos.existsById(estudoId)) {
			throw new RecursoNaoEncontradoException("Estudo não encontrado");
		}
		List<Visita> lista = visitas.findByEstudoIdOrderByDataHoraAsc(estudoId);
		Map<Long, SolicitacaoReagendamento> pendentes = mapearPendentes(lista);
		return lista.stream()
				.map(v -> VisitaCoordenadorResponse.de(v, pendentes.get(v.getId())))
				.toList();
	}

	// Web (Coordenador): aprova (com nova data/hora opcional) ou recusa o reagendamento solicitado
	@Transactional
	public VisitaCoordenadorResponse decidirReagendamento(Long solicitacaoId, Long coordenadorId,
			DecisaoReagendamentoRequest dados) {
		if (dados.decisao() != StatusSolicitacaoReagendamento.APROVADA
				&& dados.decisao() != StatusSolicitacaoReagendamento.RECUSADA) {
			throw new RegraNegocioException("DECISAO_INVALIDA",
					"A decisão deve ser APROVADA ou RECUSADA", HttpStatus.BAD_REQUEST);
		}

		SolicitacaoReagendamento solicitacao = solicitacoes.findDetalheById(solicitacaoId)
				.orElseThrow(() -> new RecursoNaoEncontradoException("Solicitação de reagendamento não encontrada"));

		if (solicitacao.getStatus() != StatusSolicitacaoReagendamento.PENDENTE) {
			throw new RegraNegocioException("SOLICITACAO_JA_DECIDIDA",
					"Esta solicitação de reagendamento já foi decidida", HttpStatus.CONFLICT);
		}

		Usuario coordenador = usuarios.findById(coordenadorId)
				.orElseThrow(() -> new RecursoNaoEncontradoException("Coordenador não encontrado"));

		Visita visita = solicitacao.getVisita();
		if (dados.decisao() == StatusSolicitacaoReagendamento.APROVADA) {
			if (dados.novaDataHora() == null) {
				throw new RegraNegocioException("NOVA_DATA_OBRIGATORIA",
						"Informe a nova data e hora da visita ao aprovar o reagendamento", HttpStatus.BAD_REQUEST);
			}
			visita.remarcar(dados.novaDataHora());
			visitas.save(visita);
		}

		solicitacao.decidir(dados.decisao(), coordenador);
		solicitacoes.save(solicitacao);
		return VisitaCoordenadorResponse.de(visita, null);
	}

	private Visita buscarVisitaDoParticipante(Long visitaId, Long usuarioId) {
		return visitas.findByIdAndCandidatoUsuarioId(visitaId, usuarioId)
				.orElseThrow(() -> new RecursoNaoEncontradoException("Visita não encontrada para este participante"));
	}

	private static void exigirStatusAgendada(Visita visita) {
		if (visita.getStatus() != StatusVisita.AGENDADA) {
			throw new RegraNegocioException("VISITA_NAO_AGENDADA",
					"Esta operação só é permitida para visitas com status AGENDADA", HttpStatus.CONFLICT);
		}
	}

	private Map<Long, SolicitacaoReagendamento> mapearPendentes(List<Visita> lista) {
		Map<Long, SolicitacaoReagendamento> mapa = new HashMap<>();
		if (lista.isEmpty()) {
			return mapa;
		}
		List<Long> ids = lista.stream().map(Visita::getId).toList();
		for (SolicitacaoReagendamento s : solicitacoes.findByVisitaIdInAndStatusOrderByCriadoEmDesc(
				ids, StatusSolicitacaoReagendamento.PENDENTE)) {
			mapa.putIfAbsent(s.getVisita().getId(), s);
		}
		return mapa;
	}

}
