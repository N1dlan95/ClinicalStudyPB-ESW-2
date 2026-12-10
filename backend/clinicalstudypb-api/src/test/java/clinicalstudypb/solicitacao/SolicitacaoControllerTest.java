package clinicalstudypb.solicitacao;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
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
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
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
import clinicalstudypb.config.SecurityConfig;
import clinicalstudypb.config.erro.RegraNegocioException;
import clinicalstudypb.config.erro.RespostaNaoAutenticado;
import clinicalstudypb.config.erro.RespostaSemPermissao;
import clinicalstudypb.solicitacao.dto.RecusaRequest;
import clinicalstudypb.solicitacao.dto.SolicitacaoResponse;
import clinicalstudypb.usuario.Perfil;

// Task 4341: rotas do coordenador para listar e decidir os pedidos (formato usado pela tela do PR #83)
@WebMvcTest(SolicitacaoController.class)
@Import({ SecurityConfig.class, JwtConfig.class, TokensRevogados.class, RespostaNaoAutenticado.class,
		RespostaSemPermissao.class })
class SolicitacaoControllerTest {

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private SolicitacaoService servico;

	@Test
	void listaComFiltrosNoFormatoDaTela() throws Exception {
		when(servico.listarDoEstudo(3L, StatusSolicitacao.PENDENTE, TipoSolicitacao.REAGENDAMENTO))
				.thenReturn(List.of(reagendamento(StatusSolicitacao.PENDENTE)));

		mvc.perform(get("/estudos/3/solicitacoes").param("status", "PENDENTE").param("tipo", "REAGENDAMENTO")
				.with(coordenador()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].tipo").value("REAGENDAMENTO"))
				.andExpect(jsonPath("$[0].participante.candidatoId").value(7))
				.andExpect(jsonPath("$[0].visita.dataHora").value("2026-12-10T09:30:00"))
				.andExpect(jsonPath("$[0].dataSugerida").value("2026-12-12"))
				.andExpect(jsonPath("$[0].criadaEm").value("2026-12-06T20:00:00"));
	}

	@Test
	void aprovarSemCorpoUsaOCoordenadorDoToken() throws Exception {
		when(servico.aprovar(eq(30L), isNull(), eq(3L))).thenReturn(reagendamento(StatusSolicitacao.APROVADA));

		mvc.perform(post("/solicitacoes/30/aprovacao").with(coordenador()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("APROVADA"));
	}

	@Test
	void aprovarComDataNoPassadoResponde400() throws Exception {
		mvc.perform(post("/solicitacoes/30/aprovacao").with(coordenador())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"dataHora\": \"2020-01-01T09:00:00\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detalhes[0].campo").value("dataHora"));
		verifyNoInteractions(servico);
	}

	@Test
	void pedidoJaDecididoResponde409() throws Exception {
		when(servico.aprovar(eq(30L), isNull(), eq(3L))).thenThrow(new RegraNegocioException("SOLICITACAO_JA_DECIDIDA",
				"Esta solicitação já foi recusada", HttpStatus.CONFLICT));

		mvc.perform(post("/solicitacoes/30/aprovacao").with(coordenador()))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.codigo").value("SOLICITACAO_JA_DECIDIDA"));
	}

	@Test
	void recusarExigeJustificativa() throws Exception {
		mvc.perform(post("/solicitacoes/30/recusa").with(coordenador())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"justificativa\": \" \"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detalhes[0].campo").value("justificativa"));
		verifyNoInteractions(servico);
	}

	@Test
	void recusarDevolveAJustificativa() throws Exception {
		when(servico.recusar(eq(30L), any(RecusaRequest.class), eq(3L)))
				.thenReturn(reagendamento(StatusSolicitacao.RECUSADA));

		mvc.perform(post("/solicitacoes/30/recusa").with(coordenador())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"justificativa\": \"Fora da janela do protocolo\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("RECUSADA"))
				.andExpect(jsonPath("$.justificativa").value("Fora da janela do protocolo"));
	}

	@ParameterizedTest
	@EnumSource(value = Perfil.class, names = "COORDENADOR", mode = EnumSource.Mode.EXCLUDE)
	void soOCoordenadorListaEDecide(Perfil perfil) throws Exception {
		RequestPostProcessor token = jwt().jwt(j -> j.subject("1"))
				.authorities(new SimpleGrantedAuthority("ROLE_" + perfil.name()));

		mvc.perform(get("/estudos/3/solicitacoes").with(token)).andExpect(status().isForbidden());
		mvc.perform(post("/solicitacoes/30/aprovacao").with(token)).andExpect(status().isForbidden());
		mvc.perform(post("/solicitacoes/30/recusa").with(token).contentType(MediaType.APPLICATION_JSON)
				.content("{\"justificativa\": \"Motivo\"}")).andExpect(status().isForbidden());
		verifyNoInteractions(servico);
	}

	@Test
	void semTokenResponde401() throws Exception {
		mvc.perform(get("/estudos/3/solicitacoes")).andExpect(status().isUnauthorized());
	}

	private static SolicitacaoResponse reagendamento(StatusSolicitacao status) {
		boolean decidida = status != StatusSolicitacao.PENDENTE;
		return new SolicitacaoResponse(30L, TipoSolicitacao.REAGENDAMENTO, status,
				new SolicitacaoResponse.Participante(7L, "Paula Participante", "paula@teste.com"),
				new SolicitacaoResponse.EstudoResumo(3L, "Estudo do Sono"),
				new SolicitacaoResponse.VisitaResumo(12L, "Seguimento de 30 dias", LocalDateTime.of(2026, 12, 10, 9, 30),
						"Consultório 1"),
				"Viagem a trabalho", LocalDate.of(2026, 12, 12), LocalDateTime.of(2026, 12, 6, 20, 0),
				decidida ? LocalDateTime.of(2026, 12, 7, 9, 0) : null, decidida ? "Carlos Coordenador" : null,
				status == StatusSolicitacao.RECUSADA ? "Fora da janela do protocolo" : null);
	}

	private static RequestPostProcessor coordenador() {
		return jwt().jwt(j -> j.subject("3")).authorities(new SimpleGrantedAuthority("ROLE_COORDENADOR"));
	}

}
