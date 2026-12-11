package clinicalstudypb.candidato;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import clinicalstudypb.candidato.dto.InclusaoResponse;
import clinicalstudypb.config.erro.RecursoNaoEncontradoException;
import clinicalstudypb.config.erro.RegraNegocioException;
import clinicalstudypb.estudo.EstadoEstudo;
import clinicalstudypb.estudo.Estudo;
import clinicalstudypb.estudo.EstudoRepository;
import clinicalstudypb.visita.Visita;
import clinicalstudypb.visita.VisitaRepository;
import clinicalstudypb.visitaprevista.VisitaPrevista;
import clinicalstudypb.visitaprevista.VisitaPrevistaRepository;

// RF11: inclusão de candidatos elegíveis, com consentimento e respeitando o limite de vagas.
// Ao incluir, instancia automaticamente as visitas previstas do protocolo do estudo para o participante.
@Service
public class InclusaoService {

	static final LocalTime HORARIO_PADRAO_VISITA = LocalTime.of(9, 0);

	private final CandidatoRepository candidatos;
	private final EstudoRepository estudos;
	private final VisitaPrevistaRepository visitasPrevistas;
	private final VisitaRepository visitas;

	public InclusaoService(CandidatoRepository candidatos, EstudoRepository estudos,
			VisitaPrevistaRepository visitasPrevistas, VisitaRepository visitas) {
		this.candidatos = candidatos;
		this.estudos = estudos;
		this.visitasPrevistas = visitasPrevistas;
		this.visitas = visitas;
	}

	// Valida nesta ordem: estudo em recrutamento, candidato elegível, consentimento e vaga disponível.
	// Candidato e estudo ficam travados até o fim da transação, para a última vaga não ser ocupada duas vezes.
	@Transactional
	public InclusaoResponse incluir(Long candidatoId) {
		Candidato candidato = candidatos.buscarParaAtualizar(candidatoId)
				.orElseThrow(() -> new RecursoNaoEncontradoException("Candidato não encontrado"));
		Long estudoId = candidato.getEstudo().getId();
		Estudo estudo = estudos.buscarParaAtualizar(estudoId)
				.orElseThrow(() -> new RecursoNaoEncontradoException("Estudo não encontrado"));

		if (estudo.getEstado() != EstadoEstudo.RECRUTAMENTO) {
			throw conflito("ESTUDO_FORA_DE_RECRUTAMENTO", "Só é possível incluir candidatos com o estudo em recrutamento");
		}
		if (candidato.getStatus() == StatusCandidato.INCLUIDO) {
			throw conflito("CANDIDATO_JA_INCLUIDO", "Este candidato já está incluído no estudo");
		}
		if (candidato.getStatus() != StatusCandidato.ELEGIVEL) {
			throw conflito("CANDIDATO_NAO_ELEGIVEL", "Só é possível incluir candidatos avaliados como elegíveis");
		}
		if (!candidato.isConsentimentoRegistrado()) {
			throw conflito("CONSENTIMENTO_NAO_REGISTRADO", "Registre o consentimento do candidato antes de incluir");
		}
		long vagasOcupadas = candidatos.countByEstudoIdAndStatus(estudoId, StatusCandidato.INCLUIDO);
		if (vagasOcupadas >= estudo.getLimiteParticipantes()) {
			throw conflito("VAGAS_ESGOTADAS", "Todas as vagas do estudo estão ocupadas");
		}

		candidato.incluir();
		instanciarVisitasDoProtocolo(estudo, candidato);
		return new InclusaoResponse(vagasOcupadas + 1, estudo.getLimiteParticipantes());
	}

	// Transforma cada VisitaPrevista (esboço do protocolo) em uma instância real em `visita` (D0 + diaPrevisto)
	private void instanciarVisitasDoProtocolo(Estudo estudo, Candidato candidato) {
		List<VisitaPrevista> esbocos = visitasPrevistas.findByEstudoIdOrderByOrdemAsc(estudo.getId());
		if (esbocos.isEmpty()) {
			return;
		}
		LocalDate d0 = candidato.getDataInclusao();
		List<Visita> instancias = esbocos.stream()
				.map(prevista -> new Visita(
						estudo,
						candidato,
						prevista,
						d0.plusDays(prevista.getDiaPrevisto()).atTime(HORARIO_PADRAO_VISITA),
						null))
				.toList();
		visitas.saveAll(instancias);
	}

	private static RegraNegocioException conflito(String codigo, String mensagem) {
		return new RegraNegocioException(codigo, mensagem, HttpStatus.CONFLICT);
	}

}
