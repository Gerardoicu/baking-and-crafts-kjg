package io.github.gerardoicu.bakingandcrafts.products;

import java.math.BigDecimal;
import java.util.UUID;

public record SellablePresentationSnapshot(
	UUID presentationId,
	String productName,
	String presentationLabel,
	BigDecimal currentPrice
) {
}
