package io.github.gerardoicu.bakingandcrafts.products;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
class ProductService {

	private static final long MAX_IMAGE_SIZE_BYTES = 5_242_880L;

	private static final int MAX_PAGE_SIZE = 100;

	private final ProductRepository products;

	private final ProductFamilyRepository productFamilies;

	private final ProductPresentationRepository presentations;

	private final ProductImageRepository images;

	ProductService(
		ProductRepository products,
		ProductFamilyRepository productFamilies,
		ProductPresentationRepository presentations,
		ProductImageRepository images
	) {
		this.products = products;
		this.productFamilies = productFamilies;
		this.presentations = presentations;
		this.images = images;
	}

	@Transactional(readOnly = true)
	List<ProductFamilyResponse> listFamilies() {
		return productFamilies.findByOrderBySortOrderAsc().stream()
			.map(ProductFamilyResponse::from)
			.toList();
	}

	@Transactional
	ProductFamilyResponse createFamily(ProductFamilyCreateRequest request) {
		CatalogName name = catalogName(request.displayName(), "Product family name");
		ensureFamilyNameAvailable(name.normalizedValue(), null);
		ProductFamily family = productFamilies.save(new ProductFamily(name, request.sortOrder(), Instant.now()));
		return ProductFamilyResponse.from(family);
	}

	@Transactional
	ProductFamilyResponse updateFamily(UUID id, ProductFamilyUpdateRequest request) {
		ProductFamily family = family(id);
		CatalogName name = catalogName(request.displayName(), "Product family name");
		ensureFamilyNameAvailable(name.normalizedValue(), id);
		family.update(name, request.sortOrder(), Instant.now());
		return ProductFamilyResponse.from(family);
	}

	@Transactional
	ProductFamilyResponse deactivateFamily(UUID id) {
		ProductFamily family = family(id);
		family.deactivate(Instant.now());
		return ProductFamilyResponse.from(family);
	}

	@Transactional
	ProductFamilyResponse reactivateFamily(UUID id) {
		ProductFamily family = family(id);
		family.reactivate(Instant.now());
		return ProductFamilyResponse.from(family);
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
		return detail(product(id));
	}

	@Transactional
	ProductDetailResponse create(ProductCreateRequest request) {
		ProductFamily family = activeFamily(request.familyId());
		ProductName name = productName(request.name());
		ensureNameAvailable(family.id(), name.normalizedValue(), null);
		try {
			Product product = products.save(new Product(family, name, request.description(), Instant.now()));
			return detail(product);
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
			return detail(product);
		}
		catch (DataIntegrityViolationException ex) {
			throw conflict(ex);
		}
	}

	@Transactional
	ProductDetailResponse deactivate(UUID id) {
		Product product = product(id);
		product.deactivate(Instant.now());
		return detail(product);
	}

	@Transactional
	ProductDetailResponse reactivate(UUID id) {
		Product product = product(id);
		product.reactivate(Instant.now());
		return detail(product);
	}

	@Transactional
	ProductPresentationResponse createPresentation(UUID productId, ProductPresentationRequest request) {
		Product product = product(productId);
		CatalogName label = catalogName(request.label(), "Presentation label");
		ensurePresentationLabelAvailable(productId, label.normalizedValue(), null);
		ProductPresentation presentation = presentations.save(
			new ProductPresentation(product, label, request.currentPrice(), Instant.now())
		);
		return ProductPresentationResponse.from(presentation);
	}

	@Transactional
	ProductPresentationResponse updatePresentation(UUID productId, UUID presentationId, ProductPresentationRequest request) {
		ProductPresentation presentation = presentation(productId, presentationId);
		CatalogName label = catalogName(request.label(), "Presentation label");
		ensurePresentationLabelAvailable(productId, label.normalizedValue(), presentationId);
		presentation.update(label, request.currentPrice(), Instant.now());
		return ProductPresentationResponse.from(presentation);
	}

	@Transactional
	ProductPresentationResponse deactivatePresentation(UUID productId, UUID presentationId) {
		ProductPresentation presentation = presentation(productId, presentationId);
		presentation.deactivate(Instant.now());
		return ProductPresentationResponse.from(presentation);
	}

	@Transactional
	ProductPresentationResponse reactivatePresentation(UUID productId, UUID presentationId) {
		ProductPresentation presentation = presentation(productId, presentationId);
		presentation.reactivate(Instant.now());
		return ProductPresentationResponse.from(presentation);
	}

	@Transactional
	ProductImageMetadataResponse replaceImage(UUID productId, MultipartFile file) {
		Product product = product(productId);
		byte[] content = imageContent(file);
		String contentType = validImageContentType(file.getContentType(), content);
		ProductImage image = images.findByProductId(productId)
			.orElse(null);
		if (image == null) {
			image = images.save(new ProductImage(product, content, contentType, file.getOriginalFilename(), Instant.now()));
		}
		else {
			image.replace(content, contentType, file.getOriginalFilename(), Instant.now());
		}
		return new ProductImageMetadataResponse(productId, image.contentType(), image.originalFilename(), image.sizeBytes());
	}

	@Transactional(readOnly = true)
	ProductImage image(UUID productId) {
		product(productId);
		return images.findByProductId(productId)
			.orElseThrow(() -> new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_IMAGE_NOT_FOUND,
				HttpStatus.NOT_FOUND,
				"Product image was not found."
			));
	}

	@Transactional
	void deleteImage(UUID productId) {
		product(productId);
		images.deleteByProductId(productId);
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

	private ProductFamily family(UUID id) {
		return productFamilies.findById(id)
			.orElseThrow(() -> new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_FAMILY_NOT_FOUND,
				HttpStatus.NOT_FOUND,
				"Product family was not found."
			));
	}

	private ProductPresentation presentation(UUID productId, UUID presentationId) {
		ProductPresentation presentation = presentations.findWithProductById(presentationId)
			.orElseThrow(() -> new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_PRESENTATION_NOT_FOUND,
				HttpStatus.NOT_FOUND,
				"Product presentation was not found."
			));
		if (!presentation.product().id().equals(productId)) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_PRESENTATION_NOT_FOUND,
				HttpStatus.NOT_FOUND,
				"Product presentation was not found."
			);
		}
		return presentation;
	}

	private ProductDetailResponse detail(Product product) {
		ProductImageMetadataResponse image = images.findMetadataByProductId(product.id()).orElse(null);
		List<ProductPresentationResponse> productPresentations = presentations.findByProductIdOrderByLabelAsc(product.id()).stream()
			.map(ProductPresentationResponse::from)
			.toList();
		return ProductDetailResponse.from(product, image, productPresentations);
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

	private CatalogName catalogName(String rawName, String fieldName) {
		try {
			return CatalogName.from(rawName, fieldName);
		}
		catch (IllegalArgumentException ex) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.VALIDATION_FAILED,
				HttpStatus.BAD_REQUEST,
				ex.getMessage()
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

	private void ensureFamilyNameAvailable(String normalizedName, UUID existingFamilyId) {
		boolean unavailable = existingFamilyId == null
			? productFamilies.existsByNormalizedName(normalizedName)
			: productFamilies.existsByNormalizedNameAndIdNot(normalizedName, existingFamilyId);
		if (unavailable) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_FAMILY_NAME_CONFLICT,
				HttpStatus.CONFLICT,
				"A product family with this name already exists."
			);
		}
	}

	private void ensurePresentationLabelAvailable(UUID productId, String normalizedLabel, UUID existingPresentationId) {
		boolean unavailable = existingPresentationId == null
			? presentations.existsByProductIdAndNormalizedLabel(productId, normalizedLabel)
			: presentations.existsByProductIdAndNormalizedLabelAndIdNot(productId, normalizedLabel, existingPresentationId);
		if (unavailable) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_PRESENTATION_NAME_CONFLICT,
				HttpStatus.CONFLICT,
				"A presentation with this label already exists for this product."
			);
		}
	}

	private byte[] imageContent(MultipartFile file) {
		if (file == null || file.isEmpty() || file.getSize() > MAX_IMAGE_SIZE_BYTES) {
			throw invalidImage();
		}
		try {
			return file.getBytes();
		}
		catch (IOException ex) {
			throw invalidImage();
		}
	}

	private String validImageContentType(String declaredContentType, byte[] content) {
		String detected = detectedContentType(content);
		if (detected == null || declaredContentType == null || !declaredContentType.equals(detected)) {
			throw invalidImage();
		}
		if (!List.of(MediaType.IMAGE_JPEG_VALUE, MediaType.IMAGE_PNG_VALUE, "image/webp").contains(detected)) {
			throw invalidImage();
		}
		return detected;
	}

	private String detectedContentType(byte[] content) {
		if (content.length >= 3
			&& (content[0] & 0xff) == 0xff
			&& (content[1] & 0xff) == 0xd8
			&& (content[2] & 0xff) == 0xff) {
			return MediaType.IMAGE_JPEG_VALUE;
		}
		if (content.length >= 8
			&& (content[0] & 0xff) == 0x89
			&& content[1] == 0x50
			&& content[2] == 0x4e
			&& content[3] == 0x47
			&& content[4] == 0x0d
			&& content[5] == 0x0a
			&& content[6] == 0x1a
			&& content[7] == 0x0a) {
			return MediaType.IMAGE_PNG_VALUE;
		}
		if (content.length >= 12
			&& content[0] == 0x52
			&& content[1] == 0x49
			&& content[2] == 0x46
			&& content[3] == 0x46
			&& content[8] == 0x57
			&& content[9] == 0x45
			&& content[10] == 0x42
			&& content[11] == 0x50) {
			return "image/webp";
		}
		return null;
	}

	private ProductCatalogException invalidImage() {
		return new ProductCatalogException(
			ProductCatalogErrorCode.PRODUCT_IMAGE_INVALID,
			HttpStatus.BAD_REQUEST,
			"Product image must be a JPEG, PNG, or WebP file up to 5 MB."
		);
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
