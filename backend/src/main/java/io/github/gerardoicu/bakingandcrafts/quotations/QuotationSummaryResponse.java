package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record QuotationSummaryResponse(
	UUID id,
	String quotationNumber,
	QuotationStatus status,
	int currentRevision,
	UUID clientId,
	String clientName,
	String clientPhone,
	Instant updatedAt,
	UUID latestIssuedVersionId,
	Integer latestIssuedRevision,
	Instant latestIssuedAt,
	BigDecimal total
) {
}
