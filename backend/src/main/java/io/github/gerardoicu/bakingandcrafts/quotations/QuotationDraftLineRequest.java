package io.github.gerardoicu.bakingandcrafts.quotations;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record QuotationDraftLineRequest(
	UUID id,

	@NotNull
	UUID presentationId,

	@Positive
	int quantity,

	@Size(max = 500)
	String customizationNote
) {
}
