package io.github.gerardoicu.bakingandcrafts.products;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class ProductService {

	private static final int MAX_PAGE_SIZE = 100;

	private final ProductRepository products;

	private final ProductFamilyRepository productFamilies;

	ProductService(ProductRepository products, ProductFamilyRepository productFamilies) {
		this.products = products;
		this.productFamilies = productFamilies;
	}

	@Transactional(readOnly = true)
	List<ProductFamilyResponse> listFamilies() {
		return productFamilies.findByActiveTrueOrderBySortOrderAsc().stream()
			.map(ProductFamilyResponse::from)
			.toList();
	}

	@Transactional(readOnly = true)
	ProductCatalogPageResponse searchProducts(
		String search,
		UUID familyId,
		ProductActiveState activeState,
		int page,
		int size,
		ProductSort sort
	) {
		PageRequest pageRequest = PageRequest.of(normalizedPage(page), normalizedSize(size), sort(sort));
		Page<ProductSummaryResponse> result = products.search(
			ProductName.normalizeSearch(search),
			familyId,
			activeFilter(activeState),
			pageRequest
		);
		return new ProductCatalogPageResponse(
			result.getContent(),
			result.getNumber(),
			result.getSize(),
			result.getTotalElements(),
			result.getTotalPages()
		);
	}

	@Transactional(readOnly = true)
	ProductDetailResponse findProduct(UUID id) {
		return ProductDetailResponse.from(product(id));
	}

	@Transactional
	ProductDetailResponse create(ProductCreateRequest request) {
		ProductFamily family = activeFamily(request.familyId());
		ProductName name = productName(request.name());
		ensureNameAvailable(family.id(), name.normalizedValue(), null);
		try {
			Product product = products.save(new Product(family, name, request.description(), Instant.now()));
			return ProductDetailResponse.from(product);
		}
		catch (DataIntegrityViolationException ex) {
			throw conflict(ex);
		}
	}

	@Transactional
	ProductDetailResponse update(UUID id, ProductUpdateRequest request) {
		Product product = product(id);
		ProductFamily family = activeFamily(request.familyId());
		ProductName name = productName(request.name());
		ensureNameAvailable(family.id(), name.normalizedValue(), product.id());
		try {
			product.update(family, name, request.description(), Instant.now());
			return ProductDetailResponse.from(product);
		}
		catch (DataIntegrityViolationException ex) {
			throw conflict(ex);
		}
	}

	@Transactional
	ProductDetailResponse deactivate(UUID id) {
		Product product = product(id);
		product.deactivate(Instant.now());
		return ProductDetailResponse.from(product);
	}

	@Transactional
	ProductDetailResponse reactivate(UUID id) {
		Product product = product(id);
		product.reactivate(Instant.now());
		return ProductDetailResponse.from(product);
	}

	private Product product(UUID id) {
		return products.findByIdWithFamily(id)
			.orElseThrow(() -> new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_NOT_FOUND,
				HttpStatus.NOT_FOUND,
				"Product was not found."
			));
	}

	private ProductFamily activeFamily(UUID id) {
		return productFamilies.findById(id)
			.filter(ProductFamily::active)
			.orElseThrow(() -> new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_FAMILY_NOT_FOUND,
				HttpStatus.NOT_FOUND,
				"Product family was not found."
			));
	}

	private ProductName productName(String rawName) {
		try {
			return ProductName.from(rawName);
		}
		catch (IllegalArgumentException ex) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.VALIDATION_FAILED,
				HttpStatus.BAD_REQUEST,
				"Product name is required."
			);
		}
	}

	private void ensureNameAvailable(UUID familyId, String normalizedName, UUID existingProductId) {
		boolean unavailable = existingProductId == null
			? products.existsByFamilyIdAndNormalizedName(familyId, normalizedName)
			: products.existsByFamilyIdAndNormalizedNameAndIdNot(familyId, normalizedName, existingProductId);
		if (unavailable) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_NAME_CONFLICT,
				HttpStatus.CONFLICT,
				"A product with this family and name already exists."
			);
		}
	}

	private RuntimeException conflict(DataIntegrityViolationException ex) {
		return new ProductCatalogException(
			ProductCatalogErrorCode.PRODUCT_NAME_CONFLICT,
			HttpStatus.CONFLICT,
			"A product with this family and name already exists."
		);
	}

	private int normalizedPage(int page) {
		return Math.max(page, 0);
	}

	private int normalizedSize(int size) {
		if (size < 1) {
			return 20;
		}
		return Math.min(size, MAX_PAGE_SIZE);
	}

	private Boolean activeFilter(ProductActiveState state) {
		ProductActiveState resolved = state == null ? ProductActiveState.ACTIVE : state;
		return switch (resolved) {
			case ACTIVE -> true;
			case INACTIVE -> false;
			case ALL -> null;
		};
	}

	private Sort sort(ProductSort sort) {
		ProductSort resolved = sort == null ? ProductSort.NAME : sort;
		return switch (resolved) {
			case NAME -> Sort.by(Sort.Order.asc("name").ignoreCase(), Sort.Order.asc("id"));
			case FAMILY -> Sort.by(Sort.Order.asc("family.displayName").ignoreCase(), Sort.Order.asc("name").ignoreCase());
			case NEWEST -> Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"));
		};
	}
}
