package io.github.gerardoicu.bakingandcrafts.clients;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import io.github.gerardoicu.bakingandcrafts.auth.ApplicationRole;
import io.github.gerardoicu.bakingandcrafts.auth.SecurityConfiguration;

@WebMvcTest(ClientController.class)
@Import({ SecurityConfiguration.class, ClientExceptionHandler.class })
@TestPropertySource(properties = "app.auth.jwt-secret=test-secret-that-is-not-for-real-use")
class ClientControllerMvcTests {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private ClientService clientService;

	@Test
	void clientCatalogRequiresAuthentication() throws Exception {
		mockMvc.perform(get("/api/v1/clients"))
			.andExpect(status().isUnauthorized());
	}

	@Test
	void clientCatalogRejectsAuthenticatedUserWithoutAdminRole() throws Exception {
		mockMvc.perform(get("/api/v1/clients")
				.with(jwt().authorities(new SimpleGrantedAuthority(ApplicationRole.USER.authority()))))
			.andExpect(status().isForbidden());
	}

	@Test
	void clientCatalogAllowsAdminRole() throws Exception {
		when(clientService.search("", ClientActiveState.ACTIVE, 0, 20))
			.thenReturn(new ClientPageResponse(List.of(), 0, 20, 0, 0));

		mockMvc.perform(get("/api/v1/clients")
				.with(jwt().authorities(new SimpleGrantedAuthority(ApplicationRole.ADMIN.authority()))))
			.andExpect(status().isOk())
			.andExpect(content().json("""
				{"items":[],"page":0,"size":20,"totalElements":0,"totalPages":0}
				"""));
	}
}
