package clinicalstudypb.painel;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import clinicalstudypb.auth.TokenService;
import clinicalstudypb.estudo.Estudo;
import clinicalstudypb.estudo.EstudoRepository;
import clinicalstudypb.usuario.Perfil;
import clinicalstudypb.usuario.Usuario;
import clinicalstudypb.usuario.UsuarioRepository;

// T-123 (RF21): painel no banco real, com as contagens dos repositórios e a autorização pelo token.
// Precisa do PostgreSQL rodando, como no CI.
@SpringBootTest
@AutoConfigureMockMvc
class PainelIntegrationTest {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private TokenService tokens;

	@Autowired
	private UsuarioRepository usuarios;

	@Autowired
	private EstudoRepository estudos;

	@Autowired
	private JdbcTemplate jdbc;

	private Usuario coordenador;
	private Usuario pesquisadora;
	private Usuario administrador;
	private Usuario participante;
	private Long estudoId;

	@BeforeEach
	void prepararDados() {
		String sufixo = UUID.randomUUID().toString();
		coordenador = salvarUsuario("coord.p." + sufixo, Perfil.COORDENADOR);
		pesquisadora = salvarUsuario("pesq.p." + sufixo, Perfil.PESQUISADOR);
		administrador = salvarUsuario("adm.p." + sufixo, Perfil.ADMINISTRADOR);
		participante = salvarUsuario("part.p." + sufixo, Perfil.PARTICIPANTE);
		estudoId = estudos.save(new Estudo("Estudo do painel", "Objetivo do teste do painel", pesquisadora,
				LocalDate.now(), null, 10)).getId();
	}

	// Apaga só o que o teste criou: o banco é compartilhado com os outros testes de integração
	@AfterEach
	void limparDados() {
		jdbc.update("""
				delete from solicitacao where candidato_id in
				(select id from candidato where estudo_id = ?)""", estudoId);
		jdbc.update("delete from visita where candidato_id in (select id from candidato where estudo_id = ?)", estudoId);
		jdbc.update("delete from candidato where estudo_id = ?", estudoId);
		jdbc.update("delete from visita_prevista where estudo_id = ?", estudoId);
		jdbc.update("delete from estudo where id = ?", estudoId);
		jdbc.update("delete from usuario where id in (?, ?, ?, ?)", coordenador.getId(), pesquisadora.getId(),
				administrador.getId(), participante.getId());
	}

	@Test
	void estudoSemMovimentoRespondeTudoZerado() throws Exception {
		mvc.perform(como(pesquisadora, get("/estudos/" + estudoId + "/painel")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.estudo.id").value(estudoId))
				.andExpect(jsonPath("$.estudo.titulo").value("Estudo do painel"))
				.andExpect(jsonPath("$.estudo.estado").value("PLANEJAMENTO"))
				.andExpect(jsonPath("$.geradoEm").isNotEmpty())
				.andExpect(jsonPath("$.candidatosPorStatus.CADASTRADO").value(0))
				.andExpect(jsonPath("$.candidatosPorStatus.INCLUIDO").value(0))
				.andExpect(jsonPath("$.vagas.ocupadas").value(0))
				.andExpect(jsonPath("$.vagas.limite").value(10))
				.andExpect(jsonPath("$.visitasPorStatus.AGENDADA").value(0))
				.andExpect(jsonPath("$.solicitacoesPendentes").value(0));
	}

	@Test
	void equipeVeAsContagensDoEstudo() throws Exception {
		Long incluido = inserirCandidato("INCLUIDO");
		inserirCandidato("CADASTRADO");
		inserirCandidato("CADASTRADO");
		Long prevista = jdbc.queryForObject("""
				insert into visita_prevista (estudo_id, ordem, nome, dia_previsto, janela_dias)
				values (?, 1, 'Triagem', 0, 30) returning id""", Long.class, estudoId);
		// Outra visita prevista: o banco só aceita um agendamento ativo de cada uma por participante
		Long retorno = jdbc.queryForObject("""
				insert into visita_prevista (estudo_id, ordem, nome, dia_previsto, janela_dias)
				values (?, 2, 'Retorno', 0, 30) returning id""", Long.class, estudoId);
		inserirVisita(incluido, retorno, "REALIZADA");
		Long agendada = inserirVisita(incluido, prevista, "AGENDADA");
		jdbc.update("""
				insert into solicitacao (candidato_id, visita_id, tipo, status, motivo, data_sugerida)
				values (?, ?, 'REAGENDAMENTO', 'PENDENTE', 'Viagem', current_date + 5)""", incluido, agendada);

		for (Usuario usuario : new Usuario[] { pesquisadora, coordenador, administrador }) {
			mvc.perform(como(usuario, get("/estudos/" + estudoId + "/painel")))
					.andExpect(status().isOk())
					.andExpect(jsonPath("$.candidatosPorStatus.CADASTRADO").value(2))
					.andExpect(jsonPath("$.candidatosPorStatus.INCLUIDO").value(1))
					.andExpect(jsonPath("$.candidatosPorStatus.RETIRADO").value(0))
					.andExpect(jsonPath("$.vagas.ocupadas").value(1))
					.andExpect(jsonPath("$.visitasPorStatus.AGENDADA").value(1))
					.andExpect(jsonPath("$.visitasPorStatus.REALIZADA").value(1))
					.andExpect(jsonPath("$.solicitacoesPendentes").value(1));
		}
	}

	@Test
	void estudoInexistenteRetorna404() throws Exception {
		mvc.perform(como(coordenador, get("/estudos/999999999/painel")))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.codigo").value("NAO_ENCONTRADO"));
	}

	@Test
	void participanteNaoAcessaOPainel() throws Exception {
		mvc.perform(como(participante, get("/estudos/" + estudoId + "/painel")))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.codigo").value("SEM_PERMISSAO"));
	}

	// ---- Apoio

	private Usuario salvarUsuario(String email, Perfil perfil) {
		return usuarios.save(new Usuario("Teste Painel", email + "@clinical.test", null, perfil, "hash"));
	}

	private Long inserirCandidato(String status) {
		return jdbc.queryForObject("""
				insert into candidato (estudo_id, nome, email, data_nascimento, status, data_inclusao)
				values (?, 'Candidato do Painel', ?, '1990-05-20', ?, ?) returning id""", Long.class,
				estudoId, UUID.randomUUID() + "@teste.com", status,
				"INCLUIDO".equals(status) ? LocalDate.now() : null);
	}

	private Long inserirVisita(Long candidatoId, Long prevista, String status) {
		return jdbc.queryForObject("""
				insert into visita (candidato_id, visita_prevista_id, data_hora, status, agendada_por_id)
				values (?, ?, now(), ?, ?) returning id""", Long.class,
				candidatoId, prevista, status, coordenador.getId());
	}

	private MockHttpServletRequestBuilder como(Usuario usuario, MockHttpServletRequestBuilder requisicao) {
		return requisicao.header("Authorization", "Bearer " + tokens.gerar(usuario).valor());
	}

}
