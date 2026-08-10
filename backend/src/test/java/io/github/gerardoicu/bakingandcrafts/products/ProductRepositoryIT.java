package io.github.gerardoicu.bakingandcrafts.products;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

@SpringBootTest
@ActiveProfiles("local")
@TestPropertySource(properties = {
	"app.auth.jwt-secret=test-secret-that-is-not-for-real-use",
	"app.auth.local-bootstrap.enabled=false"
})
class ProductRepositoryIT {

	private static final UUID PASTELES_ID = UUID.fromString("8c2aa388-ffb4-40bd-8edb-4e046c6b9d65");

	@Autowired
	private ProductRepository products;

	@Autowired
	private ProductPresentationRepository presentations;

	@Autowired
	private ProductImageRepository images;

	@Autowired
	private ProductFamilyRepository productFamilies;

	@BeforeEach
	void cleanProducts() {
		images.deleteAll();
		presentations.deleteAll();
		products.deleteAll();
	}

	@Test
	void migrationSeedsInitialProductFamiliesInBusinessOrder() {
		List<ProductFamilyResponse> families = productFamilies.findByActiveTrueOrderBySortOrderAsc().stream()
			.map(ProductFamilyResponse::from)
			.toList();

		assertThat(families).extracting(ProductFamilyResponse::displayName)
			.containsExactly(
				"Pasteles",
				"Cubiletes",
				"Cupcakes",
				"Galletas",
				"Roles",
				"Manualidades: flores de limpiapipas"
			);
	}

	@Test
	void uniqueFamilyAndNormalizedNameAppliesToInactiveProducts() {
		ProductFamily family = productFamilies.findById(PASTELES_ID).orElseThrow();
		Product product = new Product(family, ProductName.from("Pastel"), null, Instant.now());
		product.deactivate(Instant.now());
		products.saveAndFlush(product);

		assertThatThrownBy(() -> products.saveAndFlush(new Product(family, ProductName.from("  pastel  "), null, Instant.now())))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void searchReturnsProductAndFamilyProjectionInOnePageContract() {
		ProductFamily family = productFamilies.findById(PASTELES_ID).orElseThrow();
		products.save(new Product(family, ProductName.from("Pastel de piña"), "Clásico", Instant.now()));

		org.springframework.data.domain.Page<ProductSummaryResponse> page = products.search(
			"pastel",
			PASTELES_ID,
			true,
			PageRequest.of(0, 20)
		);

		assertThat(page.getContent()).singleElement()
			.satisfies(product -> {
				assertThat(product.name()).isEqualTo("Pastel de piña");
				assertThat(product.familyDisplayName()).isEqualTo("Pasteles");
				assertThat(product.active()).isTrue();
			});
	}
}
