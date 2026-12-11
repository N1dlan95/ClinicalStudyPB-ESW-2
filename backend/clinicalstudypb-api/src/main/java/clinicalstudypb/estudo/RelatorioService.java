package clinicalstudypb.estudo;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import clinicalstudypb.candidato.CandidatoRepository;
import clinicalstudypb.candidato.StatusCandidato;
import clinicalstudypb.estudo.dto.RelatorioResponse;
import clinicalstudypb.visita.StatusVisita;
import clinicalstudypb.visita.VisitaRepository;

// RF22: relatório de recrutamento e acompanhamento, somente leitura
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
	public RelatorioResponse gerar(Long estudoId) {
		Estudo estudo = estudoService.buscar(estudoId);

		long elegiveis = contar(estudoId, StatusCandidato.ELEGIVEL);
		long inelegiveis = contar(estudoId, StatusCandidato.INELEGIVEL);
		long incluidos = contar(estudoId, StatusCandidato.INCLUIDO);
		long retirados = contar(estudoId, StatusCandidato.RETIRADO);
		long cadastrados = contar(estudoId, StatusCandidato.CADASTRADO) + elegiveis + inelegiveis + incluidos
				+ retirados;

		long realizadas = contar(estudoId, StatusVisita.REALIZADA);
		long ausentes = contar(estudoId, StatusVisita.AUSENTE);
		// Agendadas e canceladas não entram na taxa; sem comparecimento registrado, não há taxa
		Double taxa = realizadas + ausentes == 0 ? null : (double) realizadas / (realizadas + ausentes);

		List<RelatorioResponse.Retirada> retiradas = candidatos
				.findByEstudoIdAndStatusOrderByRetiradaRegistradaEmDesc(estudoId, StatusCandidato.RETIRADO)
				.stream()
				.map(c -> new RelatorioResponse.Retirada(c.getId(), c.getNome(), c.getRetiradaRegistradaEm(),
						c.getMotivoRetirada()))
				.toList();

		return new RelatorioResponse(
				new RelatorioResponse.EstudoResumo(estudo.getId(), estudo.getTitulo(), estudo.getEstado(),
						estudo.getLimiteParticipantes()),
				LocalDateTime.now(),
				new RelatorioResponse.FunilRecrutamento(cadastrados, elegiveis, inelegiveis, incluidos, retirados),
				new RelatorioResponse.VisitasPorStatus(contar(estudoId, StatusVisita.AGENDADA), realizadas, ausentes,
						contar(estudoId, StatusVisita.CANCELADA)),
				taxa, retiradas);
	}

	private long contar(Long estudoId, StatusCandidato status) {
		return candidatos.countByEstudoIdAndStatus(estudoId, status);
	}

	private long contar(Long estudoId, StatusVisita status) {
		return visitas.countByParticipanteEstudoIdAndStatus(estudoId, status);
	}

}
