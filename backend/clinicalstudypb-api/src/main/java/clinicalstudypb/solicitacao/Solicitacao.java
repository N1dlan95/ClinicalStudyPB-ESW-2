package clinicalstudypb.solicitacao;

import java.time.LocalDate;
import java.time.LocalDateTime;

import clinicalstudypb.candidato.Candidato;
import clinicalstudypb.usuario.Usuario;
import clinicalstudypb.visita.Visita;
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

// RF19/RF20 (task 4334): pedido do participante pelo app, decidido pelo coordenador na web
@Entity
@Table(name = "solicitacao")
public class Solicitacao {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	// A participação no estudo (candidato INCLUIDO) que fez o pedido
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "candidato_id", nullable = false, updatable = false)
	private Candidato participante;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20, updatable = false)
	private TipoSolicitacao tipo;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private StatusSolicitacao status = StatusSolicitacao.PENDENTE;

	// Só no reagendamento: a visita e a data que o participante pediu
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "visita_id", updatable = false)
	private Visita visita;

	@Column(name = "data_sugerida", updatable = false)
	private LocalDate dataSugerida;

	@Column(nullable = false, length = 500, updatable = false)
	private String motivo;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "decidida_por_id")
	private Usuario decididaPor;

	@Column(name = "decidida_em")
	private LocalDateTime decididaEm;

	// Só na recusa
	@Column(length = 500)
	private String justificativa;

	@Column(name = "criado_em", nullable = false, updatable = false)
	private LocalDateTime criadoEm;

	@Column(name = "atualizado_em", nullable = false)
	private LocalDateTime atualizadoEm;

	protected Solicitacao() {
		// exigido pelo JPA
	}

	private Solicitacao(Candidato participante, TipoSolicitacao tipo, Visita visita, LocalDate dataSugerida,
			String motivo) {
		this.participante = participante;
		this.tipo = tipo;
		this.visita = visita;
		this.dataSugerida = dataSugerida;
		this.motivo = motivo;
	}

	// RF19: o participante é o dono da visita
	public static Solicitacao reagendamento(Visita visita, LocalDate dataSugerida, String motivo) {
		return new Solicitacao(visita.getParticipante(), TipoSolicitacao.REAGENDAMENTO, visita, dataSugerida, motivo);
	}

	// RF20
	public static Solicitacao retirada(Candidato participante, String motivo) {
		return new Solicitacao(participante, TipoSolicitacao.RETIRADA, null, null, motivo);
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

	// As validações (pedido ainda pendente, efeito da aprovação) ficam no service do coordenador
	public void aprovar(Usuario responsavel) {
		decidir(StatusSolicitacao.APROVADA, responsavel, null);
	}

	public void recusar(Usuario responsavel, String justificativa) {
		decidir(StatusSolicitacao.RECUSADA, responsavel, justificativa);
	}

	private void decidir(StatusSolicitacao decisao, Usuario responsavel, String justificativa) {
		this.status = decisao;
		this.decididaPor = responsavel;
		this.decididaEm = LocalDateTime.now();
		this.justificativa = justificativa;
	}

	public boolean isPendente() {
		return status == StatusSolicitacao.PENDENTE;
	}

	public Long getId() {
		return id;
	}

	public Candidato getParticipante() {
		return participante;
	}

	public TipoSolicitacao getTipo() {
		return tipo;
	}

	public StatusSolicitacao getStatus() {
		return status;
	}

	public Visita getVisita() {
		return visita;
	}

	public LocalDate getDataSugerida() {
		return dataSugerida;
	}

	public String getMotivo() {
		return motivo;
	}

	public Usuario getDecididaPor() {
		return decididaPor;
	}

	public LocalDateTime getDecididaEm() {
		return decididaEm;
	}

	public String getJustificativa() {
		return justificativa;
	}

	public LocalDateTime getCriadoEm() {
		return criadoEm;
	}

	public LocalDateTime getAtualizadoEm() {
		return atualizadoEm;
	}

}
