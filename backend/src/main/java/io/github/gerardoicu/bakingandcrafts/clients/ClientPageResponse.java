package io.github.gerardoicu.bakingandcrafts.clients;

import java.util.List;

public record ClientPageResponse(
	List<ClientSummaryResponse> items,
	int page,
	int size,
	long totalElements,
	int totalPages
) {
}
