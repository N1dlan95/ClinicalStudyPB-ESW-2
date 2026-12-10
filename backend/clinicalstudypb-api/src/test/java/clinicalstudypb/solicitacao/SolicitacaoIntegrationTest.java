package clinicalstudypb.solicitacao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import clinicalstudypb.candidato.Candidato;
import clinicalstudypb.candidato.CandidatoRepository;
import clinicalstudypb.estudo.Estudo;
import clinicalstudypb.estudo.EstudoRepository;
import clinicalstudypb.usuario.Perfil;
import clinicalstudypb.usuario.Usuario;
import clinicalstudypb.usuario.UsuarioRepository;
import clinicalstudypb.visita.Visita;
import clinicalstudypb.visita.VisitaRepository;

// Task 4334: migrações V15 (tabela e regras) e V16 (seed) no banco real, e as consultas do repositório.
// Cada teste roda numa transação desfeita no fim, então nada do que ele grava fica no banco compartilhado.
// Precisa do PostgreSQL rodando, como no CI.
@SpringBootTest
@Transactional
class SolicitacaoIntegrationTest {

	private static final String ESTUDO_DO_SEED = "Estudo de Qualidade do Sono em Adultos";

	@Autowired
	private SolicitacaoRepository solicitacoes;

	@Autowired
	private UsuarioRepository usuarios;

	@Autowired
	private EstudoRepository estudos;

	@Autowired
	private CandidatoRepository candidatos;

	@Autowired
	private VisitaRepository visitas;

	@Autowired
	private JdbcTemplate jdbc;

	private Usuario coordenador;
	private Long estudoId;
	private Candidato participante;
	private Visita visita;

	@BeforeEach
	void prepararDados() {
		String sufixo = UUID.randomUUID().toString();
		coordenador = usuarios.save(new Usuario("Coordenador Solicitações", "coord.sol." + sufixo + "@clinical.test",
				null, Perfil.COORDENADOR, "hash"));
		Usuario pesquisadora = usuarios.save(new Usuario("Pesquisadora Solicitações",
				"pesq.sol." + sufixo + "@clinical.test", null, Perfil.PESQUISADOR, "hash"));
		Usuario conta = usuarios.save(new Usuario("Participante Solicitações", "part.sol." + sufixo + "@teste.com",
				null, Perfil.PARTICIPANTE, "hash"));
		Estudo estudo = estudos.save(new Estudo("Estudo de solicitações", "Objetivo do teste de solicitações",
				pesquisadora, LocalDate.now(), null, 2));
		estudoId = estudo.getId();
		Long previstaId = jdbc.queryForObject("""
				insert into visita_prevista (estudo_id, ordem, nome, dia_previsto, janela_dias)
				values (?, 1, 'Triagem', 0, 30) returning id""", Long.class, estudoId);
		Long candidatoId = jdbc.queryForObject("""
				insert into candidato (estudo_id, nome, email, data_nascimento, status, data_inclusao, usuario_id)
				values (?, 'Participante Solicitações', ?, '1990-05-20', 'INCLUIDO', ?, ?) returning id""", Long.class,
				estudoId, conta.getEmail(), LocalDate.now(), conta.getId());
		Long visitaId = jdbc.queryForObject("""
				insert into visita (candidato_id, visita_prevista_id, data_hora, status, agendada_por_id)
				values (?, ?, now() + interval '3 days', 'AGENDADA', ?) returning id""", Long.class, candidatoId,
				previstaId, coordenador.getId());
		participante = candidatos.findById(candidatoId).orElseThrow();
		visita = visitas.findById(visitaId).orElseThrow();
	}

	@Test
	void seedTemDoisPedidosPendentesEUmRecusadoNoEstudoDoSono() {
		Long estudoDoSono = jdbc.queryForObject("select id from estudo where titulo = ?", Long.class, ESTUDO_DO_SEED);

		List<Solicitacao> doEstudo = solicitacoes.findByParticipanteEstudoIdOrderByCriadoEmDesc(estudoDoSono);

		assertThat(doEstudo).extracting(Solicitacao::getStatus).containsExactlyInAnyOrder(StatusSolicitacao.PENDENTE,
				StatusSolicitacao.PENDENTE, StatusSolicitacao.RECUSADA);
		assertThat(doEstudo).extracting(Solicitacao::getTipo).containsExactlyInAnyOrder(TipoSolicitacao.REAGENDAMENTO,
				TipoSolicitacao.REAGENDAMENTO, TipoSolicitacao.RETIRADA);
		assertThat(doEstudo).filteredOn(s -> s.getStatus() == StatusSolicitacao.RECUSADA).singleElement()
				.satisfies(recusada -> {
					assertThat(recusada.getJustificativa()).isNotBlank();
					assertThat(recusada.getDecididaPor().getNome()).isNotBlank();
				});
	}

	@Test
	void gravaPedidosEDecisoesComAsRegrasDoBanco() {
		Solicitacao reagendamento = solicitacoes.saveAndFlush(
				Solicitacao.reagendamento(visita, LocalDate.now().plusDays(5), "Viagem a trabalho"));
		Solicitacao retirada = solicitacoes.saveAndFlush(Solicitacao.retirada(participante, "Mudança de cidade"));

		assertThat(solicitacoes.existsByVisitaIdAndStatus(visita.getId(), StatusSolicitacao.PENDENTE)).isTrue();
		assertThat(solicitacoes.existsByParticipanteIdAndTipoAndStatus(participante.getId(), TipoSolicitacao.RETIRADA,
				StatusSolicitacao.PENDENTE)).isTrue();

		reagendamento.recusar(coordenador, "Fora da janela do protocolo");
		retirada.aprovar(coordenador);
		solicitacoes.flush();

		assertThat(solicitacoes.existsByVisitaIdAndStatus(visita.getId(), StatusSolicitacao.PENDENTE)).isFalse();
		assertThat(solicitacoes.findByParticipanteEstudoIdOrderByCriadoEmDesc(estudoId))
				.extracting(Solicitacao::getStatus)
				.containsExactlyInAnyOrder(StatusSolicitacao.RECUSADA, StatusSolicitacao.APROVADA);
		assertThat(solicitacoes.findByParticipanteUsuarioIdOrderByCriadoEmDesc(participante.getUsuario().getId()))
				.hasSize(2)
				.allSatisfy(s -> assertThat(s.getParticipante().getEstudo().getId()).isEqualTo(estudoId));
	}

	@Test
	void bancoRecusaSegundoReagendamentoPendenteDaMesmaVisita() {
		solicitacoes.saveAndFlush(Solicitacao.reagendamento(visita, LocalDate.now().plusDays(5), "Viagem"));

		assertThatThrownBy(() -> solicitacoes
				.saveAndFlush(Solicitacao.reagendamento(visita, LocalDate.now().plusDays(6), "Outra data")))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void bancoRecusaSegundaRetiradaPendenteDaMesmaParticipacao() {
		solicitacoes.saveAndFlush(Solicitacao.retirada(participante, "Mudança de cidade"));

		assertThatThrownBy(() -> solicitacoes.saveAndFlush(Solicitacao.retirada(participante, "De novo")))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void bancoExigeJustificativaNaRecusa() {
		Solicitacao pedido = solicitacoes.saveAndFlush(Solicitacao.retirada(participante, "Mudança de cidade"));

		pedido.recusar(coordenador, null);

		assertThatThrownBy(() -> solicitacoes.flush()).isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void presencaConfirmadaFicaGravadaNaVisita() {
		visita.confirmarPresenca();
		visitas.flush();

		assertThat(jdbc.queryForObject("select presenca_confirmada_em from visita where id = ?",
				Timestamp.class, visita.getId())).isNotNull();
	}

}
