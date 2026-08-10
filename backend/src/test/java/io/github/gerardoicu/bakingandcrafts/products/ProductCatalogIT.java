package io.github.gerardoicu.bakingandcrafts.products;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

@SpringBootTest
@ActiveProfiles("local")
@TestPropertySource(properties = {
	"app.auth.jwt-secret=test-secret-that-is-not-for-real-use",
	"app.auth.local-bootstrap.enabled=false"
})
class ProductCatalogIT {

	private static final UUID PASTELES_ID = UUID.fromString("8c2aa388-ffb4-40bd-8edb-4e046c6b9d65");

	private static final UUID GALLETAS_ID = UUID.fromString("fd9d4daa-62fb-4568-bb11-8800f3985fe3");

	@Autowired
	private ProductService productService;

	@Autowired
	private ProductRepository products;

	@Autowired
	private ProductPresentationRepository presentations;

	@Autowired
	private ProductImageRepository images;

	@BeforeEach
	void cleanProducts() {
		images.deleteAll();
		presentations.deleteAll();
		products.deleteAll();
	}

	@Test
	void serviceCreatesUpdatesDeactivatesAndReactivatesWithValidatedPersistence() {
		ProductDetailResponse created = productService.create(
			new ProductCreateRequest(PASTELES_ID, "Pastel de vainilla", "Clásico")
		);

		ProductDetailResponse updated = productService.update(
			created.id(),
			new ProductUpdateRequest(PASTELES_ID, "Pastel de chocolate", "Con betún")
		);
		ProductDetailResponse inactive = productService.deactivate(created.id());
		ProductDetailResponse active = productService.reactivate(created.id());

		assertThat(updated.name()).isEqualTo("Pastel de chocolate");
		assertThat(inactive.active()).isFalse();
		assertThat(active.active()).isTrue();
		assertThat(productService.findProduct(created.id()).description()).isEqualTo("Con betún");
	}
	@Test
	void serviceSearchesWithFamilySortAgainstTheRealRepositoryProjection() {
		productService.create(new ProductCreateRequest(PASTELES_ID, "Pastel de vainilla", null));
		productService.create(new ProductCreateRequest(GALLETAS_ID, "Galleta de mantequilla", null));

		ProductCatalogPageResponse page = productService.searchProducts(
			"",
			null,
			ProductActiveState.ACTIVE,
			0,
			20,
			ProductSort.FAMILY
		);

		assertThat(page.items()).extracting(ProductSummaryResponse::familyDisplayName)
			.containsExactly("Galletas", "Pasteles");
	}
}
