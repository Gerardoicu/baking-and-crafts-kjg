package io.github.gerardoicu.bakingandcrafts.quotations;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;

class QuotationPdfGeneratorTests {

	@Test
	void includesCustomerFacingContentAndExcludesInternalData() throws IOException {
		QuotationPdfGenerator generator = new QuotationPdfGenerator();
		QuotationVersionResponse version = new QuotationVersionResponse(
			UUID.fromString("df435de3-3819-4cc7-b343-c247f51ca73b"),
			"COT-2026-000001",
			1,
			Instant.parse("2026-08-10T12:00:00Z"),
			LocalDate.parse("2026-08-15"),
			"Cliente Real",
			"55 1234 5678",
			BigDecimal.valueOf(50).setScale(2),
			BigDecimal.valueOf(300).setScale(2),
			BigDecimal.valueOf(300).setScale(2),
			BigDecimal.valueOf(150).setScale(2),
			"Nota cliente",
			List.of(new QuotationVersionLineResponse(
				UUID.fromString("26829caf-c24e-4d15-b041-04b92e0b7ac0"),
				"Pastel",
				"18 cm",
				1,
				BigDecimal.valueOf(300).setScale(2),
				BigDecimal.valueOf(300).setScale(2),
				"Color rosa"
			))
		);

		String text = new PDFTextStripper().getText(Loader.loadPDF(generator.generate(version)));

		assertThat(text).contains("KJG Repostería y Manualidades", "COT-2026-000001", "Cliente Real", "Pastel");
		assertThat(text).doesNotContain("margin", "cost", "ingredient", "token", "password", "df435de3");
	}
}
