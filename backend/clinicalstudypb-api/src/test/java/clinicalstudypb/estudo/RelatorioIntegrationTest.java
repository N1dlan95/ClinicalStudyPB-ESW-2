package clinicalstudypb.estudo;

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
import clinicalstudypb.usuario.Perfil;
import clinicalstudypb.usuario.Usuario;
import clinicalstudypb.usuario.UsuarioRepository;

// RF22: relatório no banco real, com as contagens dos repositórios e a autorização pelo token.
// Precisa do PostgreSQL rodando, como no CI.
@SpringBootTest
@AutoConfigureMockMvc
class RelatorioIntegrationTest {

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
		coordenador = salvarUsuario("coord.r." + sufixo, Perfil.COORDENADOR);
		pesquisadora = salvarUsuario("pesq.r." + sufixo, Perfil.PESQUISADOR);
		administrador = salvarUsuario("adm.r." + sufixo, Perfil.ADMINISTRADOR);
		participante = salvarUsuario("part.r." + sufixo, Perfil.PARTICIPANTE);
		estudoId = estudos.save(new Estudo("Estudo do relatorio", "Objetivo do teste do relatorio", pesquisadora,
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
	void equipeVeORelatorioDoEstudo() throws Exception {
		inserirCandidato("CADASTRADO");
		Long incluido = inserirCandidato("INCLUIDO");
		Long retirado = inserirCandidato("RETIRADO");
		jdbc.update("""
				update candidato set retirada_registrada_em = now(), retirada_registrada_por_id = ?,
				motivo_retirada = 'Mudou de cidade' where id = ?""", coordenador.getId(), retirado);
		Long prevista = jdbc.queryForObject("""
				insert into visita_prevista (estudo_id, ordem, nome, dia_previsto, janela_dias)
				values (?, 1, 'Triagem', 0, 30) returning id""", Long.class, estudoId);
		inserirVisita(incluido, prevista, "REALIZADA");

		for (Usuario usuario : new Usuario[] { pesquisadora, coordenador, administrador }) {
			mvc.perform(como(usuario, get("/estudos/" + estudoId + "/relatorio")))
					.andExpect(status().isOk())
					.andExpect(jsonPath("$.estudo.titulo").value("Estudo do relatorio"))
					.andExpect(jsonPath("$.estudo.limiteParticipantes").value(10))
					.andExpect(jsonPath("$.geradoEm").isNotEmpty())
					.andExpect(jsonPath("$.recrutamento.cadastrados").value(3))
					.andExpect(jsonPath("$.recrutamento.incluidos").value(1))
					.andExpect(jsonPath("$.recrutamento.retirados").value(1))
					.andExpect(jsonPath("$.visitas.realizadas").value(1))
					.andExpect(jsonPath("$.visitas.agendadas").value(0))
					.andExpect(jsonPath("$.taxaComparecimento").value(1.0))
					.andExpect(jsonPath("$.retiradas[0].candidatoId").value(retirado))
					.andExpect(jsonPath("$.retiradas[0].motivo").value("Mudou de cidade"));
		}
	}

	@Test
	void estudoInexistenteRetorna404() throws Exception {
		mvc.perform(como(coordenador, get("/estudos/999999999/relatorio")))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.codigo").value("NAO_ENCONTRADO"));
	}

	@Test
	void participanteNaoAcessaORelatorio() throws Exception {
		mvc.perform(como(participante, get("/estudos/" + estudoId + "/relatorio")))
				.andExpect(status().isForbidden());
	}

	// ---- Apoio

	private Usuario salvarUsuario(String email, Perfil perfil) {
		return usuarios.save(new Usuario("Teste Relatorio", email + "@clinical.test", null, perfil, "hash"));
	}

	private Long inserirCandidato(String status) {
		return jdbc.queryForObject("""
				insert into candidato (estudo_id, nome, email, data_nascimento, status, data_inclusao)
				values (?, 'Candidato do Relatorio', ?, '1990-05-20', ?, ?) returning id""", Long.class,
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
