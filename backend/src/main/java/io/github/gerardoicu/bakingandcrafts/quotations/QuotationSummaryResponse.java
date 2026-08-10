package io.github.gerardoicu.bakingandcrafts.quotations;

import java.time.Instant;
import java.util.UUID;

public record QuotationSummaryResponse(
	UUID id,
	String quotationNumber,
	QuotationStatus status,
	int currentRevision,
	UUID clientId,
	Instant updatedAt
) {
}
