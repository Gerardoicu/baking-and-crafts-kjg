package io.github.gerardoicu.bakingandcrafts.products;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ContentDisposition;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
class ProductController {

	private final ProductService productService;

	ProductController(ProductService productService) {
		this.productService = productService;
	}

	@GetMapping("/api/v1/product-families")
	List<ProductFamilyResponse> families() {
		return productService.listFamilies();
	}

	@PostMapping("/api/v1/product-families")
	ResponseEntity<ProductFamilyResponse> createFamily(@Valid @RequestBody ProductFamilyCreateRequest request) {
		ProductFamilyResponse family = productService.createFamily(request);
		return ResponseEntity
			.created(URI.create("/api/v1/product-families/" + family.id()))
			.body(family);
	}

	@PutMapping("/api/v1/product-families/{id}")
	ProductFamilyResponse updateFamily(@PathVariable UUID id, @Valid @RequestBody ProductFamilyUpdateRequest request) {
		return productService.updateFamily(id, request);
	}

	@PostMapping("/api/v1/product-families/{id}/deactivate")
	ProductFamilyResponse deactivateFamily(@PathVariable UUID id) {
		return productService.deactivateFamily(id);
	}

	@PostMapping("/api/v1/product-families/{id}/reactivate")
	ProductFamilyResponse reactivateFamily(@PathVariable UUID id) {
		return productService.reactivateFamily(id);
	}

	@GetMapping("/api/v1/products")
	ProductCatalogPageResponse products(
		@RequestParam(defaultValue = "") String search,
		@RequestParam(required = false) UUID familyId,
		@RequestParam(defaultValue = "ACTIVE") ProductActiveState activeState,
		@RequestParam(defaultValue = "0") int page,
		@RequestParam(defaultValue = "20") int size,
		@RequestParam(defaultValue = "NAME") ProductSort sort
	) {
		return productService.searchProducts(search, familyId, activeState, page, size, sort);
	}

	@GetMapping("/api/v1/products/{id}")
	ProductDetailResponse product(@PathVariable UUID id) {
		return productService.findProduct(id);
	}

	@PostMapping("/api/v1/products")
	ResponseEntity<ProductDetailResponse> create(@Valid @RequestBody ProductCreateRequest request) {
		ProductDetailResponse product = productService.create(request);
		return ResponseEntity
			.created(URI.create("/api/v1/products/" + product.id()))
			.body(product);
	}

	@PutMapping("/api/v1/products/{id}")
	ProductDetailResponse update(@PathVariable UUID id, @Valid @RequestBody ProductUpdateRequest request) {
		return productService.update(id, request);
	}

	@PostMapping("/api/v1/products/{id}/deactivate")
	ProductDetailResponse deactivate(@PathVariable UUID id) {
		return productService.deactivate(id);
	}

	@PostMapping("/api/v1/products/{id}/reactivate")
	ProductDetailResponse reactivate(@PathVariable UUID id) {
		return productService.reactivate(id);
	}

	@PostMapping("/api/v1/products/{productId}/presentations")
	ResponseEntity<ProductPresentationResponse> createPresentation(
		@PathVariable UUID productId,
		@Valid @RequestBody ProductPresentationRequest request
	) {
		ProductPresentationResponse presentation = productService.createPresentation(productId, request);
		return ResponseEntity
			.created(URI.create("/api/v1/products/" + productId + "/presentations/" + presentation.id()))
			.body(presentation);
	}

	@PutMapping("/api/v1/products/{productId}/presentations/{presentationId}")
	ProductPresentationResponse updatePresentation(
		@PathVariable UUID productId,
		@PathVariable UUID presentationId,
		@Valid @RequestBody ProductPresentationRequest request
	) {
		return productService.updatePresentation(productId, presentationId, request);
	}

	@PostMapping("/api/v1/products/{productId}/presentations/{presentationId}/deactivate")
	ProductPresentationResponse deactivatePresentation(@PathVariable UUID productId, @PathVariable UUID presentationId) {
		return productService.deactivatePresentation(productId, presentationId);
	}

	@PostMapping("/api/v1/products/{productId}/presentations/{presentationId}/reactivate")
	ProductPresentationResponse reactivatePresentation(@PathVariable UUID productId, @PathVariable UUID presentationId) {
		return productService.reactivatePresentation(productId, presentationId);
	}

	@PutMapping(path = "/api/v1/products/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	ProductImageMetadataResponse replaceImage(@PathVariable UUID id, @RequestParam("file") MultipartFile file) {
		return productService.replaceImage(id, file);
	}

	@GetMapping("/api/v1/products/{id}/image")
	ResponseEntity<byte[]> image(@PathVariable UUID id) {
		ProductImage image = productService.image(id);
		ContentDisposition disposition = ContentDisposition.inline()
			.filename(image.originalFilename() == null ? "product-image" : image.originalFilename())
			.build();
		return ResponseEntity.ok()
			.contentType(MediaType.parseMediaType(image.contentType()))
			.header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
			.body(image.content());
	}

	@DeleteMapping("/api/v1/products/{id}/image")
	ResponseEntity<Void> deleteImage(@PathVariable UUID id) {
		productService.deleteImage(id);
		return ResponseEntity.noContent().build();
	}
}
