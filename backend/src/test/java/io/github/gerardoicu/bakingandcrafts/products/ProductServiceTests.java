package io.github.gerardoicu.bakingandcrafts.products;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

class ProductServiceTests {

	private static final UUID FAMILY_ID = UUID.fromString("8c2aa388-ffb4-40bd-8edb-4e046c6b9d65");

	private static final UUID PRODUCT_ID = UUID.fromString("1c9c823b-2b09-42f5-91ec-a097a03d54d8");

	private final ProductRepository products = org.mockito.Mockito.mock(ProductRepository.class);

	private final ProductFamilyRepository productFamilies = org.mockito.Mockito.mock(ProductFamilyRepository.class);

	private final ProductPresentationRepository productPresentations = org.mockito.Mockito.mock(ProductPresentationRepository.class);

	private final ProductImageRepository productImages = org.mockito.Mockito.mock(ProductImageRepository.class);

	private ProductService service;

	private ProductFamily family;

	@BeforeEach
	void setUp() {
		service = new ProductService(products, productFamilies, productPresentations, productImages);
		family = family(FAMILY_ID, "Pasteles");
		when(productImages.findByProductId(PRODUCT_ID)).thenReturn(Optional.empty());
		when(productPresentations.findByProductIdOrderByLabelAsc(PRODUCT_ID)).thenReturn(java.util.List.of());
	}

	@Test
	void createsActiveProductWithCleanDisplayNameAndNormalizedName() {
		when(productFamilies.findById(FAMILY_ID)).thenReturn(Optional.of(family));
		when(products.existsByFamilyIdAndNormalizedName(FAMILY_ID, "pastel de piña")).thenReturn(false);
		when(products.save(any(Product.class))).thenAnswer(invocation -> {
			Product product = invocation.getArgument(0);
			ReflectionTestUtils.setField(product, "id", PRODUCT_ID);
			return product;
		});

		ProductDetailResponse response = service.create(
			new ProductCreateRequest(FAMILY_ID, "  Pastel   de Piña  ", "  Para eventos  ")
		);

		assertThat(response.id()).isEqualTo(PRODUCT_ID);
		assertThat(response.name()).isEqualTo("Pastel de Piña");
		assertThat(response.description()).isEqualTo("Para eventos");
		assertThat(response.active()).isTrue();
	}

	@Test
	void rejectsDuplicateNameInsideSameFamilyAcrossAllLifecycleStates() {
		when(productFamilies.findById(FAMILY_ID)).thenReturn(Optional.of(family));
		when(products.existsByFamilyIdAndNormalizedName(FAMILY_ID, "roles")).thenReturn(true);

		assertThatThrownBy(() -> service.create(new ProductCreateRequest(FAMILY_ID, "Roles", null)))
			.isInstanceOf(ProductCatalogException.class)
			.satisfies(error -> {
				ProductCatalogException exception = (ProductCatalogException) error;
				assertThat(exception.errorCode()).isEqualTo(ProductCatalogErrorCode.PRODUCT_NAME_CONFLICT);
				assertThat(exception.status()).isEqualTo(HttpStatus.CONFLICT);
			});
	}

	@Test
	void deactivatesAndReactivatesProductWithoutDeletingIt() {
		Product product = product(family, true);
		when(products.findByIdWithFamily(PRODUCT_ID)).thenReturn(Optional.of(product));

		ProductDetailResponse inactive = service.deactivate(PRODUCT_ID);

		assertThat(inactive.active()).isFalse();
		verify(products).findByIdWithFamily(PRODUCT_ID);

		ProductDetailResponse active = service.reactivate(PRODUCT_ID);

		assertThat(active.active()).isTrue();
	}

	@Test
	void searchUsesProductOwnedNameNormalizationAndTypedSort() {
		when(products.search(any(), any(), any(), any(Pageable.class)))
			.thenReturn(new PageImpl<>(java.util.List.of()));

		service.searchProducts("  Pastel   de   Piña  ", FAMILY_ID, ProductActiveState.ALL, 0, 20, ProductSort.FAMILY);

		verify(products).search(
			org.mockito.ArgumentMatchers.eq("pastel de piña"),
			org.mockito.ArgumentMatchers.eq(FAMILY_ID),
			org.mockito.ArgumentMatchers.isNull(),
			any(Pageable.class)
		);
	}

	@Test
	void deactivatesAndReactivatesProductFamilyWithoutDeletingIt() {
		when(productFamilies.findById(FAMILY_ID)).thenReturn(Optional.of(family));

		ProductFamilyResponse inactive = service.deactivateFamily(FAMILY_ID);

		assertThat(inactive.active()).isFalse();

		ProductFamilyResponse active = service.reactivateFamily(FAMILY_ID);

		assertThat(active.active()).isTrue();
	}

	@Test
	void deactivatesAndReactivatesPresentationWithoutDeletingIt() {
		Product product = product(family, true);
		ProductPresentation presentation = new ProductPresentation(
			product,
			CatalogName.from("18 cm", "Presentation label"),
			java.math.BigDecimal.valueOf(300),
			Instant.now()
		);
		ReflectionTestUtils.setField(presentation, "id", UUID.fromString("26829caf-c24e-4d15-b041-04b92e0b7ac0"));
		when(productPresentations.findWithProductById(UUID.fromString("26829caf-c24e-4d15-b041-04b92e0b7ac0")))
			.thenReturn(Optional.of(presentation));

		ProductPresentationResponse inactive = service.deactivatePresentation(PRODUCT_ID, UUID.fromString("26829caf-c24e-4d15-b041-04b92e0b7ac0"));

		assertThat(inactive.active()).isFalse();

		ProductPresentationResponse active = service.reactivatePresentation(PRODUCT_ID, UUID.fromString("26829caf-c24e-4d15-b041-04b92e0b7ac0"));

		assertThat(active.active()).isTrue();
	}

	@Test
	void rejectsOversizedImages() {
		Product product = product(family, true);
		when(products.findByIdWithFamily(PRODUCT_ID)).thenReturn(Optional.of(product));
		org.springframework.web.multipart.MultipartFile file = org.mockito.Mockito.mock(org.springframework.web.multipart.MultipartFile.class);
		when(file.isEmpty()).thenReturn(false);
		when(file.getSize()).thenReturn(5_242_881L);

		assertThatThrownBy(() -> service.replaceImage(PRODUCT_ID, file))
			.isInstanceOf(ProductCatalogException.class)
			.satisfies(error -> assertThat(((ProductCatalogException) error).errorCode()).isEqualTo(ProductCatalogErrorCode.PRODUCT_IMAGE_INVALID));
	}

	@Test
	void rejectsImagesWhoseDeclaredMimeTypeDoesNotMatchMagicBytes() {
		Product product = product(family, true);
		when(products.findByIdWithFamily(PRODUCT_ID)).thenReturn(Optional.of(product));
		MockMultipartFile file = new MockMultipartFile(
			"file",
			"cake.png",
			"image/png",
			new byte[] { (byte) 0xff, (byte) 0xd8, (byte) 0xff }
		);

		assertThatThrownBy(() -> service.replaceImage(PRODUCT_ID, file))
			.isInstanceOf(ProductCatalogException.class)
			.satisfies(error -> assertThat(((ProductCatalogException) error).errorCode()).isEqualTo(ProductCatalogErrorCode.PRODUCT_IMAGE_INVALID));
	}

	private ProductFamily family(UUID id, String displayName) {
		ProductFamily productFamily = new ProductFamily();
		ReflectionTestUtils.setField(productFamily, "id", id);
		ReflectionTestUtils.setField(productFamily, "code", displayName.toLowerCase(java.util.Locale.ROOT));
		ReflectionTestUtils.setField(productFamily, "displayName", displayName);
		ReflectionTestUtils.setField(productFamily, "sortOrder", 10);
		ReflectionTestUtils.setField(productFamily, "active", true);
		return productFamily;
	}

	private Product product(ProductFamily productFamily, boolean active) {
		Product product = new Product(productFamily, ProductName.from("Pastel"), null, Instant.now());
		ReflectionTestUtils.setField(product, "id", PRODUCT_ID);
		ReflectionTestUtils.setField(product, "active", active);
		return product;
	}
}
