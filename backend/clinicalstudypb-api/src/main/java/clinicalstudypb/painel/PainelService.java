package clinicalstudypb.painel;

import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import clinicalstudypb.candidato.CandidatoRepository;
import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.config.erro.RecursoNaoEncontradoException;
import clinicalstudypb.estudo.Estudo;
import clinicalstudypb.estudo.EstudoRepository;
import clinicalstudypb.painel.dto.PainelResponse;
import clinicalstudypb.solicitacao.SolicitacaoRepository;
import clinicalstudypb.solicitacao.StatusSolicitacao;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.VisitaRepository;

// T-123 (RF21): painel de acompanhamento, somente leitura. Uma contagem por status, então o número de
// consultas não cresce com o tamanho do estudo.
@Service
public class PainelService {

	private final EstudoRepository estudos;
	private final CandidatoRepository candidatos;
	private final VisitaRepository visitas;
	private final SolicitacaoRepository solicitacoes;

	public PainelService(EstudoRepository estudos, CandidatoRepository candidatos, VisitaRepository visitas,
			SolicitacaoRepository solicitacoes) {
		this.estudos = estudos;
		this.candidatos = candidatos;
		this.visitas = visitas;
		this.solicitacoes = solicitacoes;
	}

	@Transactional(readOnly = true)
	public PainelResponse consultar(Long estudoId) {
		Estudo estudo = estudos.findById(estudoId)
				.orElseThrow(() -> new RecursoNaoEncontradoException("Estudo não encontrado"));

		Map<StatusCandidato, Long> candidatosPorStatus = new EnumMap<>(StatusCandidato.class);
		for (StatusCandidato status : StatusCandidato.values()) {
			candidatosPorStatus.put(status, candidatos.countByEstudoIdAndStatus(estudoId, status));
		}
		Map<StatusVisita, Long> visitasPorStatus = new EnumMap<>(StatusVisita.class);
		for (StatusVisita status : StatusVisita.values()) {
			visitasPorStatus.put(status, visitas.countByParticipanteEstudoIdAndStatus(estudoId, status));
		}

		return new PainelResponse(
				new PainelResponse.EstudoResumo(estudo.getId(), estudo.getTitulo(), estudo.getEstado()),
				LocalDateTime.now(), candidatosPorStatus,
				new PainelResponse.Vagas(candidatosPorStatus.get(StatusCandidato.INCLUIDO),
						estudo.getLimiteParticipantes()),
				visitasPorStatus,
				solicitacoes.countByParticipanteEstudoIdAndStatus(estudoId, StatusSolicitacao.PENDENTE));
	}

}
