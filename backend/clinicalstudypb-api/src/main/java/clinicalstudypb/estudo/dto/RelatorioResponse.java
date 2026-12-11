package clinicalstudypb.estudo.dto;

import java.time.LocalDateTime;
import java.util.List;

import clinicalstudypb.estudo.EstadoEstudo;

// RF22: o formato que a tela web lê (features/relatorio/tipos.ts). O CSV é montado no front a partir daqui.
public record RelatorioResponse(EstudoResumo estudo, LocalDateTime geradoEm, FunilRecrutamento recrutamento,
		VisitasPorStatus visitas, Double taxaComparecimento, List<Retirada> retiradas) {

	public record EstudoResumo(Long id, String titulo, EstadoEstudo estado, int limiteParticipantes) {
	}

	public record FunilRecrutamento(long cadastrados, long elegiveis, long inelegiveis, long incluidos,
			long retirados) {
	}

	public record VisitasPorStatus(long agendadas, long realizadas, long ausentes, long canceladas) {
	}

	public record Retirada(Long candidatoId, String nome, LocalDateTime registradaEm, String motivo) {
	}

}
