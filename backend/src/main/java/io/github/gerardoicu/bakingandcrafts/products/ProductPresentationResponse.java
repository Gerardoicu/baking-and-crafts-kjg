package io.github.gerardoicu.bakingandcrafts.products;

import java.math.BigDecimal;
import java.util.UUID;

public record ProductPresentationResponse(
	UUID id,
	String label,
	BigDecimal currentPrice,
	boolean active
) {
	static ProductPresentationResponse from(ProductPresentation presentation) {
		return new ProductPresentationResponse(
			presentation.id(),
			presentation.label(),
			presentation.currentPrice(),
			presentation.active()
		);
	}
}
