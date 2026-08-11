package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record QuotationVersionResponse(
	UUID id,
	String quotationNumber,
	int revision,
	Instant issuedAt,
	LocalDate expiresOn,
	String clientName,
	String clientPhone,
	BigDecimal depositPercent,
	BigDecimal subtotal,
	BigDecimal total,
	BigDecimal depositAmount,
	String notes,
	List<QuotationVersionLineResponse> lines
) {
	static QuotationVersionResponse from(QuotationVersion version, List<QuotationVersionLineResponse> lines) {
		BigDecimal subtotal = MoneyValues.money(lines.stream()
			.map(QuotationVersionLineResponse::lineTotal)
			.reduce(BigDecimal.ZERO, BigDecimal::add));
		BigDecimal total = MoneyValues.money(subtotal);
		return new QuotationVersionResponse(
			version.id(),
			version.quotationNumber(),
			version.revision(),
			version.issuedAt(),
			version.expiresOn(),
			version.clientName(),
			version.clientPhone(),
			version.depositPercent(),
			subtotal,
			total,
			MoneyValues.percentAmount(total, version.depositPercent()),
			version.notes(),
			lines
		);
	}
}
