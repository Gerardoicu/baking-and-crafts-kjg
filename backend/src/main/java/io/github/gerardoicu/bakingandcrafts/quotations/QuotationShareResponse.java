package io.github.gerardoicu.bakingandcrafts.quotations;

public record QuotationShareResponse(
	String message,
	String whatsappUrl,
	String fallbackInstruction
) {
}
