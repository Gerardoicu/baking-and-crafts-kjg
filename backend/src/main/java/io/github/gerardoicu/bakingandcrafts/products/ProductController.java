package io.github.gerardoicu.bakingandcrafts.products;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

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
}
