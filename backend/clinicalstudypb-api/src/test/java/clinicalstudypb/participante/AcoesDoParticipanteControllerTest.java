package clinicalstudypb.participante;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import clinicalstudypb.auth.JwtConfig;
import clinicalstudypb.auth.TokensRevogados;
import clinicalstudypb.candidato.dto.RetiradaRequest;
import clinicalstudypb.config.SecurityConfig;
import clinicalstudypb.config.erro.RegraNegocioException;
import clinicalstudypb.config.erro.RespostaNaoAutenticado;
import clinicalstudypb.config.erro.RespostaSemPermissao;
import clinicalstudypb.participante.dto.ReagendamentoRequest;
import clinicalstudypb.participante.dto.VisitaDoParticipanteResponse;
import clinicalstudypb.solicitacao.StatusSolicitacao;
import clinicalstudypb.solicitacao.TipoSolicitacao;
import clinicalstudypb.solicitacao.dto.SolicitacaoResponse;
import clinicalstudypb.visita.StatusVisita;

// Tasks 4335 (RF19) e 4339 (RF20): rotas do app para confirmar presença e pedir reagendamento e retirada
@WebMvcTest(AcoesDoParticipanteController.class)
@Import({ SecurityConfig.class, JwtConfig.class, TokensRevogados.class, RespostaNaoAutenticado.class,
		RespostaSemPermissao.class })
class AcoesDoParticipanteControllerTest {

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private AcoesDoParticipanteService servico;

	@Test
	void confirmacaoUsaOUsuarioDoTokenEDevolveAVisita() throws Exception {
		when(servico.confirmarPresenca(12L, 40L)).thenReturn(new VisitaDoParticipanteResponse(12L, 3L, "Estudo do Sono",
				"Seguimento de 30 dias", LocalDateTime.of(2026, 12, 10, 9, 30), "Consultório 1", StatusVisita.AGENDADA,
				LocalDateTime.of(2026, 12, 6, 20, 0)));

		mvc.perform(post("/participantes/me/visitas/12/confirmacao").with(participante(40L)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("AGENDADA"))
				.andExpect(jsonPath("$.presencaConfirmadaEm").value("2026-12-06T20:00:00"));
	}

	@Test
	void segundaConfirmacaoResponde409ComOCodigo() throws Exception {
		when(servico.confirmarPresenca(12L, 40L)).thenThrow(new RegraNegocioException("PRESENCA_JA_CONFIRMADA",
				"A presença nesta visita já foi confirmada", HttpStatus.CONFLICT));

		mvc.perform(post("/participantes/me/visitas/12/confirmacao").with(participante(40L)))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.codigo").value("PRESENCA_JA_CONFIRMADA"));
	}

	@Test
	void pedidoDeReagendamentoResponde201NoFormatoDaTelaDoCoordenador() throws Exception {
		LocalDate novaData = LocalDate.now().plusDays(5);
		when(servico.pedirReagendamento(eq(12L), any(ReagendamentoRequest.class), eq(40L)))
				.thenReturn(new SolicitacaoResponse(30L, TipoSolicitacao.REAGENDAMENTO, StatusSolicitacao.PENDENTE,
						new SolicitacaoResponse.Participante(7L, "Paula Participante", "paula@teste.com"),
						new SolicitacaoResponse.EstudoResumo(3L, "Estudo do Sono"),
						new SolicitacaoResponse.VisitaResumo(12L, "Seguimento de 30 dias",
								LocalDateTime.of(2026, 12, 10, 9, 30), "Consultório 1"),
						"Viagem a trabalho", novaData, LocalDateTime.of(2026, 12, 6, 20, 0), null, null, null));

		mvc.perform(post("/participantes/me/visitas/12/reagendamento").with(participante(40L))
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"dataSugerida\": \"%s\", \"motivo\": \"Viagem a trabalho\"}".formatted(novaData)))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.tipo").value("REAGENDAMENTO"))
				.andExpect(jsonPath("$.status").value("PENDENTE"))
				.andExpect(jsonPath("$.participante.nome").value("Paula Participante"))
				.andExpect(jsonPath("$.visita.nome").value("Seguimento de 30 dias"))
				.andExpect(jsonPath("$.dataSugerida").value(novaData.toString()));
	}

	@Test
	void pedidoSemMotivoOuComDataPassadaResponde400SemChamarOServico() throws Exception {
		mvc.perform(post("/participantes/me/visitas/12/reagendamento").with(participante(40L))
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"dataSugerida\": \"%s\", \"motivo\": \" \"}".formatted(LocalDate.now().plusDays(5))))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detalhes[0].campo").value("motivo"));
		mvc.perform(post("/participantes/me/visitas/12/reagendamento").with(participante(40L))
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"dataSugerida\": \"%s\", \"motivo\": \"Viagem\"}".formatted(LocalDate.now().minusDays(1))))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detalhes[0].campo").value("dataSugerida"));
		verifyNoInteractions(servico);
	}

	@Test
	void pedidoDeRetiradaResponde201ComOPedidoPendente() throws Exception {
		when(servico.pedirRetirada(eq(3L), any(RetiradaRequest.class), eq(40L)))
				.thenReturn(new SolicitacaoResponse(31L, TipoSolicitacao.RETIRADA, StatusSolicitacao.PENDENTE,
						new SolicitacaoResponse.Participante(7L, "Paula Participante", "paula@teste.com"),
						new SolicitacaoResponse.EstudoResumo(3L, "Estudo do Sono"), null, "Mudança de cidade", null,
						LocalDateTime.of(2026, 12, 6, 20, 0), null, null, null));

		mvc.perform(post("/participantes/me/estudos/3/retirada").with(participante(40L))
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"motivo\": \"Mudança de cidade\"}"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.tipo").value("RETIRADA"))
				.andExpect(jsonPath("$.status").value("PENDENTE"))
				.andExpect(jsonPath("$.visita").doesNotExist())
				.andExpect(jsonPath("$.estudo.titulo").value("Estudo do Sono"));
	}

	@Test
	void pedidoDeRetiradaSemMotivoResponde400() throws Exception {
		mvc.perform(post("/participantes/me/estudos/3/retirada").with(participante(40L))
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"motivo\": \"\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detalhes[0].campo").value("motivo"));
		verifyNoInteractions(servico);
	}

	@Test
	void pedidosDaContaUsamOUsuarioDoToken() throws Exception {
		when(servico.solicitacoes(40L)).thenReturn(List.of(new SolicitacaoResponse(31L, TipoSolicitacao.RETIRADA,
				StatusSolicitacao.RECUSADA, new SolicitacaoResponse.Participante(7L, "Paula Participante",
						"paula@teste.com"),
				new SolicitacaoResponse.EstudoResumo(3L, "Estudo do Sono"), null, "Mudança de cidade", null,
				LocalDateTime.of(2026, 12, 6, 20, 0), LocalDateTime.of(2026, 12, 7, 9, 0), "Carlos Coordenador",
				"Conversamos por telefone e você decidiu continuar")));

		mvc.perform(get("/participantes/me/solicitacoes").with(participante(40L)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].status").value("RECUSADA"))
				.andExpect(jsonPath("$[0].decididaPor").value("Carlos Coordenador"))
				.andExpect(jsonPath("$[0].justificativa").value("Conversamos por telefone e você decidiu continuar"));
	}

	@Test
	void equipeNaoUsaAsRotasDoApp() throws Exception {
		RequestPostProcessor coordenador = jwt().jwt(j -> j.subject("3"))
				.authorities(new SimpleGrantedAuthority("ROLE_COORDENADOR"));

		mvc.perform(post("/participantes/me/visitas/12/confirmacao").with(coordenador))
				.andExpect(status().isForbidden());
		verifyNoInteractions(servico);
	}

	@Test
	void semTokenResponde401() throws Exception {
		mvc.perform(post("/participantes/me/visitas/12/confirmacao")).andExpect(status().isUnauthorized());
	}

	private static RequestPostProcessor participante(Long usuarioId) {
		return jwt().jwt(j -> j.subject(usuarioId.toString()))
				.authorities(new SimpleGrantedAuthority("ROLE_PARTICIPANTE"));
	}

}
