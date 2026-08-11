package io.github.gerardoicu.bakingandcrafts.quotations;

import java.util.UUID;

import io.github.gerardoicu.bakingandcrafts.products.SellablePresentationSnapshot;

import java.math.BigDecimal;

public record QuotationDraftLineResponse(
	UUID id,
	UUID presentationId,
	String productName,
	String presentationLabel,
	BigDecimal quotedUnitPrice,
	int quantity,
	String customizationNote,
	int sortOrder
) {
	static QuotationDraftLineResponse from(QuotationDraftLine line, SellablePresentationSnapshot snapshot) {
		return new QuotationDraftLineResponse(
			line.id(),
			line.presentationId(),
			snapshot.productName(),
			snapshot.presentationLabel(),
			line.quotedUnitPrice(),
			line.quantity(),
			line.customizationNote(),
			line.sortOrder()
		);
	}
}
