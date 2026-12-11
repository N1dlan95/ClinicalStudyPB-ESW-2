package clinicalstudypb.visita;

import java.time.LocalDateTime;

import clinicalstudypb.usuario.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "solicitacao_reagendamento")
public class SolicitacaoReagendamento {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "visita_id", nullable = false, updatable = false)
	private Visita visita;

	@Column(length = 500)
	private String justificativa;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private StatusSolicitacaoReagendamento status = StatusSolicitacaoReagendamento.PENDENTE;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "decidido_por_id")
	private Usuario decididoPor;

	@Column(name = "decidido_em")
	private LocalDateTime decididoEm;

	@Column(name = "criado_em", nullable = false, updatable = false)
	private LocalDateTime criadoEm;

	protected SolicitacaoReagendamento() {
		// exigido pelo JPA
	}

	public SolicitacaoReagendamento(Visita visita, String justificativa) {
		this.visita = visita;
		this.justificativa = justificativa;
		this.status = StatusSolicitacaoReagendamento.PENDENTE;
	}

	@PrePersist
	void aoCriar() {
		if (criadoEm == null) {
			criadoEm = LocalDateTime.now();
		}
	}

	public void decidir(StatusSolicitacaoReagendamento novoStatus, Usuario coordenador) {
		this.status = novoStatus;
		this.decididoPor = coordenador;
		this.decididoEm = LocalDateTime.now();
	}

	public Long getId() {
		return id;
	}

	public Visita getVisita() {
		return visita;
	}

	public String getJustificativa() {
		return justificativa;
	}

	public StatusSolicitacaoReagendamento getStatus() {
		return status;
	}

	public Usuario getDecididoPor() {
		return decididoPor;
	}

	public LocalDateTime getDecididoEm() {
		return decididoEm;
	}

	public LocalDateTime getCriadoEm() {
		return criadoEm;
	}

}
