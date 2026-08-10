package io.github.gerardoicu.bakingandcrafts.quotations;

import java.util.List;

public record QuotationPageResponse(
	List<QuotationSummaryResponse> items,
	int page,
	int size,
	long totalElements,
	int totalPages
) {
}
