package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.util.UUID;

public record QuotationVersionLineResponse(
	UUID presentationId,
	String productName,
	String presentationLabel,
	int quantity,
	BigDecimal unitPrice,
	BigDecimal lineTotal,
	String customizationNote
) {
	static QuotationVersionLineResponse from(QuotationVersionLine line) {
		return new QuotationVersionLineResponse(
			line.presentationId(),
			line.productName(),
			line.presentationLabel(),
			line.quantity(),
			line.unitPrice(),
			line.lineTotal(),
			line.customizationNote()
		);
	}
}
