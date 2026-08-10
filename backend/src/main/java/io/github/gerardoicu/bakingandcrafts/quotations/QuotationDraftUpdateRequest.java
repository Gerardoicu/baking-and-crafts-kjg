package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record QuotationDraftUpdateRequest(
	@NotNull
	UUID clientId,

	@Positive
	int validityDays,

	@DecimalMin("0.00")
	@DecimalMax("100.00")
	@Digits(integer = 3, fraction = 2)
	BigDecimal depositPercent,

	@Size(max = 1000)
	String notes,

	@Valid
	List<QuotationDraftLineRequest> lines
) {
}
