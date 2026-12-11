package clinicalstudypb.solicitacao.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

import clinicalstudypb.solicitacao.Solicitacao;
import clinicalstudypb.solicitacao.StatusSolicitacao;
import clinicalstudypb.solicitacao.TipoSolicitacao;
import clinicalstudypb.usuario.Usuario;

// RF19/RF20: um pedido do participante, no formato usado pelo app e pela tela do coordenador (PR #83).
// visita e dataSugerida só vêm no reagendamento; decididaEm, decididaPor e justificativa, depois da decisão.
public record SolicitacaoResponse(
		Long id,
		TipoSolicitacao tipo,
		StatusSolicitacao status,
		Participante participante,
		EstudoResumo estudo,
		VisitaResumo visita,
		String motivo,
		LocalDate dataSugerida,
		LocalDateTime criadaEm,
		LocalDateTime decididaEm,
		String decididaPor,
		String justificativa) {

	public record Participante(Long candidatoId, String nome, String email) {
	}

	public record EstudoResumo(Long id, String titulo) {
	}

	// nome é o da visita prevista; dataHora e local são os da visita agendada
	public record VisitaResumo(Long id, String nome, LocalDateTime dataHora, String local) {
	}

	public static SolicitacaoResponse de(Solicitacao solicitacao) {
		var participante = solicitacao.getParticipante();
		var estudo = participante.getEstudo();
		var visita = solicitacao.getVisita();
		return new SolicitacaoResponse(
				solicitacao.getId(),
				solicitacao.getTipo(),
				solicitacao.getStatus(),
				new Participante(participante.getId(), participante.getNome(), participante.getEmail()),
				new EstudoResumo(estudo.getId(), estudo.getTitulo()),
				visita == null ? null
						: new VisitaResumo(visita.getId(), visita.getVisitaPrevista().getNome(), visita.getDataHora(),
								visita.getLocal()),
				solicitacao.getMotivo(),
				solicitacao.getDataSugerida(),
				solicitacao.getCriadoEm(),
				solicitacao.getDecididaEm(),
				nome(solicitacao.getDecididaPor()),
				solicitacao.getJustificativa());
	}

	private static String nome(Usuario usuario) {
		return usuario == null ? null : usuario.getNome();
	}

}
