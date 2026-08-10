package io.github.gerardoicu.bakingandcrafts.products;

import java.util.List;

public record ProductCatalogPageResponse(
	List<ProductSummaryResponse> items,
	int page,
	int size,
	long totalElements,
	int totalPages
) {
}
