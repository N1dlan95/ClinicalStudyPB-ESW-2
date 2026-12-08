package clinicalstudypb.solicitacao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;

import clinicalstudypb.auth.TokenService;
import clinicalstudypb.estudo.Estudo;
import clinicalstudypb.estudo.EstudoRepository;
import clinicalstudypb.usuario.Perfil;
import clinicalstudypb.usuario.Usuario;
import clinicalstudypb.usuario.UsuarioRepository;

// Task 4342 (RF19/RF20): o fluxo completo pela API, no PostgreSQL real. O participante pede pelo app (com o token
// dele) e o coordenador decide na web. Precisa do PostgreSQL rodando, como no CI.
@SpringBootTest
@AutoConfigureMockMvc
class SolicitacaoFluxoIntegrationTest {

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
	private Usuario paula;
	private Usuario outraConta;
	private Long estudoId;
	private Long participanteId;
	private Long visitaId;
	private LocalDateTime dataHoraDaVisita;

	@BeforeEach
	void prepararDados() {
		String sufixo = UUID.randomUUID().toString();
		coordenador = usuarios.save(new Usuario("Coordenador Pedidos", "coord.ped." + sufixo + "@clinical.test", null,
				Perfil.COORDENADOR, "hash"));
		pesquisadora = usuarios.save(new Usuario("Pesquisadora Pedidos", "pesq.ped." + sufixo + "@clinical.test", null,
				Perfil.PESQUISADOR, "hash"));
		paula = usuarios.save(new Usuario("Paula Pedidos", "paula.ped." + sufixo + "@teste.com", null,
				Perfil.PARTICIPANTE, "hash"));
		outraConta = usuarios.save(new Usuario("Outra Conta Pedidos", "outra.ped." + sufixo + "@teste.com", null,
				Perfil.PARTICIPANTE, "hash"));
		Estudo estudo = estudos.save(new Estudo("Estudo de pedidos", "Objetivo do teste de pedidos", pesquisadora,
				LocalDate.now(), null, 2));
		estudoId = estudo.getId();
		jdbc.update("update estudo set estado = 'EXECUCAO' where id = ?", estudoId);
		Long previstaId = jdbc.queryForObject("""
				insert into visita_prevista (estudo_id, ordem, nome, dia_previsto, janela_dias)
				values (?, 1, 'Seguimento', 10, 30) returning id""", Long.class, estudoId);
		participanteId = jdbc.queryForObject("""
				insert into candidato (estudo_id, nome, email, data_nascimento, status, data_inclusao, usuario_id)
				values (?, 'Paula Pedidos', ?, '1990-05-20', 'INCLUIDO', ?, ?) returning id""", Long.class, estudoId,
				paula.getEmail(), LocalDate.now(), paula.getId());
		dataHoraDaVisita = LocalDate.now().plusDays(3).atTime(9, 30);
		visitaId = jdbc.queryForObject("""
				insert into visita (candidato_id, visita_prevista_id, data_hora, local, status, agendada_por_id)
				values (?, ?, ?, 'Consultório 1', 'AGENDADA', ?) returning id""", Long.class, participanteId, previstaId,
				dataHoraDaVisita, coordenador.getId());
	}

	// Apaga só o que o teste criou: o banco é compartilhado com os outros testes de integração
	@AfterEach
	void limparDados() {
		jdbc.update("delete from solicitacao where candidato_id in (select id from candidato where estudo_id = ?)",
				estudoId);
		jdbc.update("delete from visita where candidato_id in (select id from candidato where estudo_id = ?)", estudoId);
		jdbc.update("delete from candidato where estudo_id = ?", estudoId);
		jdbc.update("delete from visita_prevista where estudo_id = ?", estudoId);
		jdbc.update("delete from estudo where id = ?", estudoId);
		jdbc.update("delete from usuario where id in (?, ?, ?, ?)", coordenador.getId(), pesquisadora.getId(),
				paula.getId(), outraConta.getId());
	}

	@Test
	void reagendamentoAprovadoMudaADataDaVisitaNoMesmoHorario() throws Exception {
		LocalDate dataPedida = LocalDate.now().plusDays(6);
		Long pedido = idDe(pedirReagendamento(paula, dataPedida, "Viagem a trabalho")
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.status").value("PENDENTE")));

		mvc.perform(como(coordenador, get("/estudos/" + estudoId + "/solicitacoes").param("status", "PENDENTE")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].id").value(pedido))
				.andExpect(jsonPath("$[0].participante.nome").value("Paula Pedidos"))
				.andExpect(jsonPath("$[0].visita.nome").value("Seguimento"));

		mvc.perform(como(coordenador, post("/solicitacoes/" + pedido + "/aprovacao")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("APROVADA"))
				.andExpect(jsonPath("$.decididaPor").value("Coordenador Pedidos"));

		assertThat(jdbc.queryForObject("select data_hora from visita where id = ?", LocalDateTime.class, visitaId))
				.isEqualTo(dataPedida.atTime(LocalTime.of(9, 30)));
		assertThat(statusDaVisita()).isEqualTo("AGENDADA");

		// A decisão não se repete
		mvc.perform(como(coordenador, post("/solicitacoes/" + pedido + "/aprovacao")))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.codigo").value("SOLICITACAO_JA_DECIDIDA"));
	}

	@Test
	void retiradaAprovadaCancelaAsVisitasELiberaAVaga() throws Exception {
		Long pedido = idDe(pedirRetirada(paula, "Mudança de cidade").andExpect(status().isCreated()));
		assertThat(statusDoParticipante()).isEqualTo("INCLUIDO");

		mvc.perform(como(coordenador, post("/solicitacoes/" + pedido + "/aprovacao")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("APROVADA"));

		assertThat(statusDoParticipante()).isEqualTo("RETIRADO");
		assertThat(jdbc.queryForObject("select motivo_retirada from candidato where id = ?", String.class,
				participanteId)).isEqualTo("Mudança de cidade");
		assertThat(statusDaVisita()).isEqualTo("CANCELADA");
		assertThat(jdbc.queryForObject("select count(*) from candidato where estudo_id = ? and status = 'INCLUIDO'",
				Integer.class, estudoId)).isZero();

		// Já retirado, não pede de novo
		pedirRetirada(paula, "De novo")
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.codigo").value("PARTICIPANTE_JA_RETIRADO"));
	}

	@Test
	void recusaMantemOParticipanteEAVisita() throws Exception {
		Long reagendamento = idDe(pedirReagendamento(paula, LocalDate.now().plusDays(6), "Viagem"));
		Long retirada = idDe(pedirRetirada(paula, "Mudança de cidade"));

		mvc.perform(como(coordenador, post("/solicitacoes/" + reagendamento + "/recusa")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"justificativa\": \"Fora da janela do protocolo\"}")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("RECUSADA"));
		mvc.perform(como(coordenador, post("/solicitacoes/" + retirada + "/recusa")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"justificativa\": \"Você decidiu continuar no estudo\"}")))
				.andExpect(status().isOk());

		assertThat(statusDoParticipante()).isEqualTo("INCLUIDO");
		assertThat(statusDaVisita()).isEqualTo("AGENDADA");
		assertThat(jdbc.queryForObject("select data_hora from visita where id = ?", LocalDateTime.class, visitaId))
				.isEqualTo(dataHoraDaVisita);

		// O participante acompanha as decisões no app
		mvc.perform(como(paula, get("/participantes/me/solicitacoes")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2))
				.andExpect(jsonPath("$[?(@.tipo == 'RETIRADA')].justificativa")
						.value("Você decidiu continuar no estudo"));
	}

	@Test
	void umPedidoPendentePorVisitaEPorParticipacao() throws Exception {
		pedirReagendamento(paula, LocalDate.now().plusDays(6), "Viagem").andExpect(status().isCreated());
		pedirReagendamento(paula, LocalDate.now().plusDays(7), "Outra data")
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.codigo").value("SOLICITACAO_PENDENTE"));

		pedirRetirada(paula, "Mudança de cidade").andExpect(status().isCreated());
		pedirRetirada(paula, "De novo")
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.codigo").value("SOLICITACAO_PENDENTE"));
	}

	@Test
	void confirmarPresencaGravaNaVisitaUmaVezSo() throws Exception {
		mvc.perform(como(paula, post("/participantes/me/visitas/" + visitaId + "/confirmacao")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.presencaConfirmadaEm").isNotEmpty());
		assertThat(jdbc.queryForObject("select presenca_confirmada_em is not null from visita where id = ?",
				Boolean.class, visitaId)).isTrue();

		mvc.perform(como(paula, post("/participantes/me/visitas/" + visitaId + "/confirmacao")))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.codigo").value("PRESENCA_JA_CONFIRMADA"));
	}

	@Test
	void reagendamentoAprovadoPedeNovaConfirmacaoDePresenca() throws Exception {
		mvc.perform(como(paula, post("/participantes/me/visitas/" + visitaId + "/confirmacao")))
				.andExpect(status().isOk());
		Long pedido = idDe(pedirReagendamento(paula, LocalDate.now().plusDays(6), "Viagem a trabalho"));

		mvc.perform(como(coordenador, post("/solicitacoes/" + pedido + "/aprovacao")))
				.andExpect(status().isOk());

		// A confirmação era da data antiga: some com o reagendamento e pode ser feita de novo
		assertThat(jdbc.queryForObject("select presenca_confirmada_em is null from visita where id = ?",
				Boolean.class, visitaId)).isTrue();
		mvc.perform(como(paula, post("/participantes/me/visitas/" + visitaId + "/confirmacao")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.presencaConfirmadaEm").isNotEmpty());
	}

	@Test
	void outroParticipanteNaoVeNemMexeNoQueNaoEDele() throws Exception {
		mvc.perform(como(outraConta, post("/participantes/me/visitas/" + visitaId + "/confirmacao")))
				.andExpect(status().isNotFound());
		pedirReagendamento(outraConta, LocalDate.now().plusDays(6), "Viagem").andExpect(status().isNotFound());
		pedirRetirada(outraConta, "Mudança de cidade").andExpect(status().isNotFound());

		pedirRetirada(paula, "Mudança de cidade").andExpect(status().isCreated());
		mvc.perform(como(outraConta, get("/participantes/me/solicitacoes")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(0));
	}

	@Test
	void perfisSemPermissaoRecebem403() throws Exception {
		Long pedido = idDe(pedirRetirada(paula, "Mudança de cidade"));

		// Pesquisador não lista nem decide; participante não decide; equipe não usa as rotas do app
		mvc.perform(como(pesquisadora, get("/estudos/" + estudoId + "/solicitacoes")))
				.andExpect(status().isForbidden());
		mvc.perform(como(pesquisadora, post("/solicitacoes/" + pedido + "/aprovacao")))
				.andExpect(status().isForbidden());
		mvc.perform(como(paula, post("/solicitacoes/" + pedido + "/aprovacao")))
				.andExpect(status().isForbidden());
		mvc.perform(como(coordenador, post("/participantes/me/estudos/" + estudoId + "/retirada")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"motivo\": \"Teste\"}")))
				.andExpect(status().isForbidden());

		assertThat(statusDoParticipante()).isEqualTo("INCLUIDO");
	}

	private ResultActions pedirReagendamento(Usuario conta, LocalDate data, String motivo) throws Exception {
		return mvc.perform(como(conta, post("/participantes/me/visitas/" + visitaId + "/reagendamento")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"dataSugerida\": \"%s\", \"motivo\": \"%s\"}".formatted(data, motivo))));
	}

	private ResultActions pedirRetirada(Usuario conta, String motivo) throws Exception {
		return mvc.perform(como(conta, post("/participantes/me/estudos/" + estudoId + "/retirada")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"motivo\": \"%s\"}".formatted(motivo))));
	}

	private static Long idDe(ResultActions resposta) throws Exception {
		Number id = JsonPath.read(resposta.andReturn().getResponse().getContentAsString(), "$.id");
		return id.longValue();
	}

	private String statusDoParticipante() {
		return jdbc.queryForObject("select status from candidato where id = ?", String.class, participanteId);
	}

	private String statusDaVisita() {
		return jdbc.queryForObject("select status from visita where id = ?", String.class, visitaId);
	}

	private MockHttpServletRequestBuilder como(Usuario usuario, MockHttpServletRequestBuilder requisicao) {
		return requisicao.header("Authorization", "Bearer " + tokens.gerar(usuario).valor());
	}

}
