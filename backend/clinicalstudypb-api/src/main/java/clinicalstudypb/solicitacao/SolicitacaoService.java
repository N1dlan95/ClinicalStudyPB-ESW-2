package clinicalstudypb.solicitacao;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import clinicalstudypb.candidato.RetiradaService;
import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.candidato.dto.RetiradaRequest;
import clinicalstudypb.config.erro.RecursoNaoEncontradoException;
import clinicalstudypb.config.erro.RegraNegocioException;
import clinicalstudypb.config.erro.ValidacaoException;
import clinicalstudypb.estudo.EstudoRepository;
import clinicalstudypb.solicitacao.dto.AprovacaoRequest;
import clinicalstudypb.solicitacao.dto.RecusaRequest;
import clinicalstudypb.solicitacao.dto.SolicitacaoResponse;
import clinicalstudypb.usuario.Usuario;
import clinicalstudypb.usuario.UsuarioRepository;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.Visita;
import clinicalstudypb.visita.VisitaService;
import clinicalstudypb.visita.dto.VisitaReagendamentoRequest;

// RF19/RF20 (task 4341): o coordenador lista e decide os pedidos dos participantes. Aprovar aplica o pedido com as
// regras que já existem: o reagendamento do VisitaService (janela do protocolo) e a retirada do RetiradaService
// (cancela as visitas agendadas e libera a vaga). Cada pedido é decidido uma vez só.
@Service
public class SolicitacaoService {

	private final SolicitacaoRepository solicitacoes;
	private final EstudoRepository estudos;
	private final UsuarioRepository usuarios;
	private final VisitaService visitas;
	private final RetiradaService retiradas;

	public SolicitacaoService(SolicitacaoRepository solicitacoes, EstudoRepository estudos, UsuarioRepository usuarios,
			VisitaService visitas, RetiradaService retiradas) {
		this.solicitacoes = solicitacoes;
		this.estudos = estudos;
		this.usuarios = usuarios;
		this.visitas = visitas;
		this.retiradas = retiradas;
	}

	// Mais recentes primeiro; status e tipo são filtros opcionais
	@Transactional(readOnly = true)
	public List<SolicitacaoResponse> listarDoEstudo(Long estudoId, StatusSolicitacao status, TipoSolicitacao tipo) {
		if (!estudos.existsById(estudoId)) {
			throw new RecursoNaoEncontradoException("Estudo não encontrado");
		}
		return solicitacoes.findByParticipanteEstudoIdOrderByCriadoEmDesc(estudoId).stream()
				.filter(solicitacao -> status == null || solicitacao.getStatus() == status)
				.filter(solicitacao -> tipo == null || solicitacao.getTipo() == tipo)
				.map(SolicitacaoResponse::de)
				.toList();
	}

	@Transactional
	public SolicitacaoResponse aprovar(Long id, AprovacaoRequest dados, Long responsavelId) {
		Solicitacao pedido = buscarPendente(id);
		if (pedido.getTipo() == TipoSolicitacao.REAGENDAMENTO) {
			reagendar(pedido, dados == null ? null : dados.dataHora());
		} else {
			retiradas.retirar(pedido.getParticipante().getId(), new RetiradaRequest(pedido.getMotivo()), responsavelId);
		}
		pedido.aprovar(responsavel(responsavelId));
		return SolicitacaoResponse.de(pedido);
	}

	@Transactional
	public SolicitacaoResponse recusar(Long id, RecusaRequest dados, Long responsavelId) {
		Solicitacao pedido = buscarPendente(id);
		pedido.recusar(responsavel(responsavelId), dados.justificativa().trim());
		return SolicitacaoResponse.de(pedido);
	}

	// Sem data informada pelo coordenador, vale a data pedida no mesmo horário da visita; o local não muda
	private void reagendar(Solicitacao pedido, LocalDateTime dataHoraDoCoordenador) {
		Visita visita = pedido.getVisita();
		if (pedido.getParticipante().getStatus() == StatusCandidato.RETIRADO) {
			throw conflito("PARTICIPANTE_JA_RETIRADO", "O participante já foi retirado do estudo");
		}
		if (visita.getStatus() != StatusVisita.AGENDADA) {
			throw conflito("VISITA_NAO_AGENDADA",
					"A visita já foi " + visita.getStatus().name().toLowerCase() + " e não pode ser reagendada");
		}
		LocalDateTime novaDataHora = dataHoraDoCoordenador != null ? dataHoraDoCoordenador
				: pedido.getDataSugerida().atTime(visita.getDataHora().toLocalTime());
		if (!novaDataHora.isAfter(LocalDateTime.now())) {
			throw new ValidacaoException("dataHora", "A data pedida já passou. Informe uma nova data e hora");
		}
		visitas.reagendar(visita.getId(), new VisitaReagendamentoRequest(novaDataHora, visita.getLocal()));
	}

	// Trava o pedido: duas decisões ao mesmo tempo não passam juntas
	private Solicitacao buscarPendente(Long id) {
		Solicitacao pedido = solicitacoes.buscarParaAtualizar(id)
				.orElseThrow(() -> new RecursoNaoEncontradoException("Solicitação não encontrada"));
		if (!pedido.isPendente()) {
			throw conflito("SOLICITACAO_JA_DECIDIDA",
					"Esta solicitação já foi " + pedido.getStatus().name().toLowerCase());
		}
		return pedido;
	}

	private Usuario responsavel(Long responsavelId) {
		return usuarios.findById(responsavelId)
				.orElseThrow(() -> new RegraNegocioException("NAO_AUTENTICADO", "Sessão inválida. Entre novamente",
						HttpStatus.UNAUTHORIZED));
	}

	private static RegraNegocioException conflito(String codigo, String mensagem) {
		return new RegraNegocioException(codigo, mensagem, HttpStatus.CONFLICT);
	}

}
