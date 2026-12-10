package clinicalstudypb.config;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import clinicalstudypb.config.erro.RespostaNaoAutenticado;
import clinicalstudypb.config.erro.RespostaSemPermissao;
import clinicalstudypb.usuario.Perfil;

@Configuration
public class SecurityConfig {

	private static final String ADMINISTRADOR = Perfil.ADMINISTRADOR.name();
	private static final String PESQUISADOR = Perfil.PESQUISADOR.name();
	private static final String COORDENADOR = Perfil.COORDENADOR.name();
	private static final String PARTICIPANTE = Perfil.PARTICIPANTE.name();

	// RF02: só o login é público; as demais rotas exigem o token JWT no cabeçalho Authorization.
	// RF03: cada rota libera apenas os perfis previstos na especificação e no openapi.yaml.
	// O perfil vem da claim "perfil" do token, convertida em ROLE_<PERFIL> pelo JwtConfig.
	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthenticationConverter conversorJwt,
			RespostaNaoAutenticado respostaNaoAutenticado, RespostaSemPermissao respostaSemPermissao)
			throws Exception {
		http
			.csrf(AbstractHttpConfigurer::disable)
			.cors(Customizer.withDefaults())
			.sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
			.authorizeHttpRequests(rotas -> rotas
				.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
				.requestMatchers(HttpMethod.POST, "/auth/login").permitAll()
				.requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
				.requestMatchers("/error").permitAll()
				// Autenticação: qualquer perfil logado
				.requestMatchers("/auth/**").authenticated()
				// RF17/RF18: app do participante. Os dados vêm sempre do usuário do token, nunca de um id na URL.
				.requestMatchers("/participantes/me", "/participantes/me/**").hasRole(PARTICIPANTE)
				// RF01: usuários e perfis, somente administrador
				.requestMatchers("/usuarios", "/usuarios/**", "/perfis").hasRole(ADMINISTRADOR)
				// RF08: candidatos de um estudo, somente coordenador. Fica antes das regras de /estudos/**,
				// porque a primeira regra que combina com a rota é a que vale.
				.requestMatchers("/estudos/*/candidatos", "/estudos/*/candidatos/**").hasRole(COORDENADOR)
				// RF19/RF20: pedidos dos participantes. Só o coordenador lista, aprova e recusa; também antes de /estudos/**
				.requestMatchers("/estudos/*/solicitacoes", "/solicitacoes/**").hasRole(COORDENADOR)
				// RF15: histórico do participante (só leitura), antes da regra de /candidatos/**
				.requestMatchers(HttpMethod.GET, "/candidatos/*/historico").hasAnyRole(PESQUISADOR, COORDENADOR, ADMINISTRADOR)
				// RF09 a RF13: avaliação, consentimento, inclusão, conta do participante e visitas, somente coordenador
				.requestMatchers("/candidatos/**").hasRole(COORDENADOR)
				// RF14: consulta dos resultados da visita, antes da regra de /visitas/** (o PUT fica com o coordenador)
				.requestMatchers(HttpMethod.GET, "/visitas/*/resultados").hasAnyRole(PESQUISADOR, COORDENADOR, ADMINISTRADOR)
				.requestMatchers("/visitas", "/visitas/**").hasRole(COORDENADOR)
				// RF12: o coordenador agenda a partir das visitas previstas do protocolo, então pesquisador, coordenador
				// e administrador consultam a lista. Cadastrar, editar e excluir continuam só com o pesquisador.
				.requestMatchers(HttpMethod.GET, "/estudos/*/visitas-previstas").hasAnyRole(PESQUISADOR, COORDENADOR, ADMINISTRADOR)
				// RF06: visitas previstas, somente pesquisador. Esta regra precede /estudos/**.
				.requestMatchers("/estudos/*/visitas-previstas", "/estudos/*/visitas-previstas/**").hasRole(PESQUISADOR)
				// RF07: mudança de estado, antes das regras genéricas de /estudos/**
				.requestMatchers(HttpMethod.PATCH, "/estudos/*/estado").hasRole(PESQUISADOR)
				// RF04: o pesquisador cadastra e edita estudos; pesquisador, coordenador e administrador consultam
				// (a consulta inclui o painel do RF21, GET /estudos/{id}/painel)
				.requestMatchers(HttpMethod.GET, "/estudos", "/estudos/**").hasAnyRole(PESQUISADOR, COORDENADOR, ADMINISTRADOR)
				.requestMatchers(HttpMethod.POST, "/estudos").hasRole(PESQUISADOR)
				.requestMatchers(HttpMethod.PUT, "/estudos/**").hasRole(PESQUISADOR)
				// RF05: o pesquisador cadastra e remove critérios (o PUT já vale pela regra de /estudos/**; o GET, também)
				.requestMatchers(HttpMethod.POST, "/estudos/*/criterios").hasRole(PESQUISADOR)
				.requestMatchers(HttpMethod.DELETE, "/estudos/*/criterios/*").hasRole(PESQUISADOR)
				// Rota sem regra explícita fica bloqueada até ser liberada aqui
				.anyRequest().denyAll())
			.oauth2ResourceServer(servidor -> servidor
				.jwt(jwt -> jwt.jwtAuthenticationConverter(conversorJwt))
				.authenticationEntryPoint(respostaNaoAutenticado)
				.accessDeniedHandler(respostaSemPermissao))
			.exceptionHandling(excecoes -> excecoes
				.authenticationEntryPoint(respostaNaoAutenticado)
				.accessDeniedHandler(respostaSemPermissao));
		return http.build();
	}

	// Origens da web e do mobile em desenvolvimento que podem chamar a API direto pelo navegador
	@Bean
	CorsConfigurationSource corsConfigurationSource(@Value("${clinicalstudypb.cors.origens}") List<String> origens) {
		CorsConfiguration cors = new CorsConfiguration();
		cors.setAllowedOrigins(origens);
		cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
		cors.setAllowedHeaders(List.of("Authorization", "Content-Type"));
		UrlBasedCorsConfigurationSource fonte = new UrlBasedCorsConfigurationSource();
		fonte.registerCorsConfiguration("/**", cors);
		return fonte;
	}

	@Bean
	PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

}
