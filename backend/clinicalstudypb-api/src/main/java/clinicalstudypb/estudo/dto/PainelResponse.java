package clinicalstudypb.estudo.dto;

public record PainelResponse(
    long totalCandidatos,
    long participantesIncluidos,
    long visitasRealizadas,
    long visitasPendentes
) {
}