package io.github.gerardoicu.bakingandcrafts.products;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import io.github.gerardoicu.bakingandcrafts.auth.ApplicationRole;
import io.github.gerardoicu.bakingandcrafts.auth.SecurityConfiguration;

@WebMvcTest(ProductController.class)
@Import({ SecurityConfiguration.class, ProductCatalogExceptionHandler.class })
@TestPropertySource(properties = "app.auth.jwt-secret=test-secret-that-is-not-for-real-use")
class ProductControllerMvcTests {

	private static final UUID FAMILY_ID = UUID.fromString("8c2aa388-ffb4-40bd-8edb-4e046c6b9d65");

	private static final UUID PRODUCT_ID = UUID.fromString("1c9c823b-2b09-42f5-91ec-a097a03d54d8");

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private ProductService productService;

	@Test
	void productCatalogRequiresAuthentication() throws Exception {
		mockMvc.perform(get("/api/v1/products"))
			.andExpect(status().isUnauthorized());

		mockMvc.perform(get("/api/v1/product-families"))
			.andExpect(status().isUnauthorized());
	}

	@Test
	void productCatalogRejectsAuthenticatedUserWithoutAdminRole() throws Exception {
		mockMvc.perform(get("/api/v1/products")
				.with(jwt().authorities(new SimpleGrantedAuthority(ApplicationRole.USER.authority()))))
			.andExpect(status().isForbidden());
	}

	@Test
	void productCatalogAllowsAdminRole() throws Exception {
		when(productService.searchProducts("", null, ProductActiveState.ACTIVE, 0, 20, ProductSort.NAME))
			.thenReturn(new ProductCatalogPageResponse(List.of(), 0, 20, 0, 0));

		mockMvc.perform(get("/api/v1/products")
				.with(jwt().authorities(new SimpleGrantedAuthority(ApplicationRole.ADMIN.authority()))))
			.andExpect(status().isOk())
			.andExpect(content().json("""
				{"items":[],"page":0,"size":20,"totalElements":0,"totalPages":0}
				"""));
	}

	@Test
	void createsProductWithTypedContract() throws Exception {
		ProductDetailResponse response = productDetail(true);
		when(productService.create(any(ProductCreateRequest.class))).thenReturn(response);

		mockMvc.perform(post("/api/v1/products")
				.with(jwt().authorities(new SimpleGrantedAuthority(ApplicationRole.ADMIN.authority())))
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{"familyId":"8c2aa388-ffb4-40bd-8edb-4e046c6b9d65","name":"Pastel de vainilla","description":"Clásico"}
					"""))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.id").value(PRODUCT_ID.toString()))
			.andExpect(jsonPath("$.familyDisplayName").value("Pasteles"));
	}

	@Test
	void validationUsesProductLocalProblemDetail() throws Exception {
		mockMvc.perform(post("/api/v1/products")
				.with(jwt().authorities(new SimpleGrantedAuthority(ApplicationRole.ADMIN.authority())))
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{"familyId":"8c2aa388-ffb4-40bd-8edb-4e046c6b9d65","name":"","description":null}
					"""))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.code").value(ProductCatalogErrorCode.VALIDATION_FAILED.name()));
	}

	@Test
	void conflictUsesProductLocalProblemDetail() throws Exception {
		when(productService.update(eq(PRODUCT_ID), any(ProductUpdateRequest.class)))
			.thenThrow(new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_NAME_CONFLICT,
				org.springframework.http.HttpStatus.CONFLICT,
				"A product with this family and name already exists."
			));

		mockMvc.perform(put("/api/v1/products/{id}", PRODUCT_ID)
				.with(jwt().authorities(new SimpleGrantedAuthority(ApplicationRole.ADMIN.authority())))
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{"familyId":"8c2aa388-ffb4-40bd-8edb-4e046c6b9d65","name":"Pastel","description":null}
					"""))
			.andExpect(status().isConflict())
			.andExpect(jsonPath("$.code").value(ProductCatalogErrorCode.PRODUCT_NAME_CONFLICT.name()));
	}

	private ProductDetailResponse productDetail(boolean active) {
		return new ProductDetailResponse(
			PRODUCT_ID,
			"Pastel de vainilla",
			FAMILY_ID,
			"Pasteles",
			"Clásico",
			active,
			Instant.parse("2026-08-09T00:00:00Z"),
			Instant.parse("2026-08-09T00:00:00Z"),
			null,
			List.of()
		);
	}
}
