package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record QuotationDetailResponse(
	UUID id,
	String quotationNumber,
	QuotationStatus status,
	int currentRevision,
	UUID clientId,
	int validityDays,
	BigDecimal depositPercent,
	String notes,
	List<QuotationDraftLineResponse> draftLines,
	List<QuotationVersionResponse> versions
) {
}
