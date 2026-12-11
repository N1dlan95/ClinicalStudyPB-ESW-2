package clinicalstudypb.visita;

import java.time.LocalDateTime;

import clinicalstudypb.candidato.Candidato;
import clinicalstudypb.estudo.Estudo;
import clinicalstudypb.visitaprevista.VisitaPrevista;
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
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "visita")
public class Visita {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "estudo_id", nullable = false, updatable = false)
	private Estudo estudo;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "candidato_id", nullable = false, updatable = false)
	private Candidato candidato;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "visita_prevista_id", nullable = false)
	private VisitaPrevista visitaPrevista;

	@Column(name = "data_hora", nullable = false)
	private LocalDateTime dataHora;

	@Column(length = 160)
	private String local;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private StatusVisita status = StatusVisita.AGENDADA;

	@Column(name = "presenca_confirmada", nullable = false)
	private boolean presencaConfirmada;

	@Column(name = "presenca_confirmada_em")
	private LocalDateTime presencaConfirmadaEm;

	@Column(length = 500)
	private String observacoes;

	@Column(name = "motivo_cancelamento", length = 500)
	private String motivoCancelamento;

	@Column(name = "criado_em", nullable = false, updatable = false)
	private LocalDateTime criadoEm;

	@Column(name = "atualizado_em", nullable = false)
	private LocalDateTime atualizadoEm;

	protected Visita() {
		// exigido pelo JPA
	}

	public Visita(Estudo estudo, Candidato candidato, VisitaPrevista visitaPrevista, LocalDateTime dataHora,
			String local) {
		this.estudo = estudo;
		this.candidato = candidato;
		this.visitaPrevista = visitaPrevista;
		this.dataHora = dataHora;
		this.local = local;
		this.status = StatusVisita.AGENDADA;
	}

	@PrePersist
	void aoCriar() {
		criadoEm = LocalDateTime.now();
		atualizadoEm = criadoEm;
	}

	@PreUpdate
	void aoAtualizar() {
		atualizadoEm = LocalDateTime.now();
	}

	public void confirmarPresenca() {
		this.presencaConfirmada = true;
		this.presencaConfirmadaEm = LocalDateTime.now();
	}

	public void limparConfirmacaoPresenca() {
		this.presencaConfirmada = false;
		this.presencaConfirmadaEm = null;
	}

	public void remarcar(LocalDateTime novaDataHora) {
		this.dataHora = novaDataHora;
		this.presencaConfirmada = false;
		this.presencaConfirmadaEm = null;
	}

	public Long getId() {
		return id;
	}

	public Estudo getEstudo() {
		return estudo;
	}

	public Candidato getCandidato() {
		return candidato;
	}

	public VisitaPrevista getVisitaPrevista() {
		return visitaPrevista;
	}

	public LocalDateTime getDataHora() {
		return dataHora;
	}

	public String getLocal() {
		return local;
	}

	public StatusVisita getStatus() {
		return status;
	}

	public boolean isPresencaConfirmada() {
		return presencaConfirmada;
	}

	public LocalDateTime getPresencaConfirmadaEm() {
		return presencaConfirmadaEm;
	}

	public String getObservacoes() {
		return observacoes;
	}

	public String getMotivoCancelamento() {
		return motivoCancelamento;
	}

	public LocalDateTime getCriadoEm() {
		return criadoEm;
	}

	public LocalDateTime getAtualizadoEm() {
		return atualizadoEm;
	}

}
