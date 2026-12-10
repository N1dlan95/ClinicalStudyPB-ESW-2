package clinicalstudypb.usuario;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

// RF01: filtros da listagem de usuários, no banco com as contas de demonstração (migração V2)
@SpringBootTest
class UsuarioFiltrosIntegrationTest {

	@Autowired
	private UsuarioRepository usuarios;

	@Test
	void semFiltroTrazTodos() {
		assertThat(usuarios.findAll(UsuarioFiltros.comFiltros(null, null, "  ")))
				.hasSize((int) usuarios.count());
	}

	@Test
	void filtraPorPerfilESituacao() {
		assertThat(usuarios.findAll(UsuarioFiltros.comFiltros(Perfil.COORDENADOR, true, null)))
				.isNotEmpty()
				.allMatch(usuario -> usuario.getPerfil() == Perfil.COORDENADOR && usuario.isAtivo());
	}

	@Test
	void buscaNoEmailSemDiferenciarMaiusculas() {
		assertThat(usuarios.findAll(UsuarioFiltros.comFiltros(null, null, " ADMIN@clinical ")))
				.extracting(Usuario::getEmail)
				.containsExactly("admin@clinicalstudypb.test");
	}

}
