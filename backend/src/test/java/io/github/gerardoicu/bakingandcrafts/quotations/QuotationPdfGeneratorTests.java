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
			Instant.parse("2026-08-11T02:19:18.857475Z"),
			LocalDate.parse("2026-08-15"),
			"Cliente Real con acentos ñandú",
			"55 1234 5678",
			BigDecimal.valueOf(50).setScale(2),
			BigDecimal.valueOf(520).setScale(2),
			BigDecimal.valueOf(520).setScale(2),
			BigDecimal.valueOf(260).setScale(2),
			"Nota cliente con piña, café y corazón.",
			List.of(
				new QuotationVersionLineResponse(
					UUID.fromString("26829caf-c24e-4d15-b041-04b92e0b7ac0"),
					"Pastel de piña",
					"20 cm doble altura",
					2,
					BigDecimal.valueOf(150).setScale(2),
					BigDecimal.valueOf(300).setScale(2),
					"Texto feliz cumple Esmeralda"
				),
				new QuotationVersionLineResponse(
					UUID.fromString("cd149ef2-4951-456c-8c59-cb73ebbd1618"),
					"Galletas decoradas con descripción larga para revisar el ajuste de texto",
					"Docena",
					1,
					BigDecimal.valueOf(220).setScale(2),
					BigDecimal.valueOf(220).setScale(2),
					"Nota larga para confirmar que la descripción no invade otras columnas ni pierde caracteres en español."
				)
			)
		);

		String text = new PDFTextStripper().getText(Loader.loadPDF(generator.generate(version)));

		assertThat(text).contains(
			"KJG Repostería y Manualidades",
			"Cotización",
			"COT-2026-000001",
			"Revisión 1",
			"Cliente Real con acentos ñandú",
			"Teléfono (WhatsApp)",
			"10 de agosto de 2026",
			"15 de agosto de 2026",
			"Cantidad",
			"Producto y presentación",
			"Precio unitario",
			"Importe",
			"Pastel de piña",
			"20 cm doble altura",
			"$150.00",
			"$300.00",
			"Total",
			"$520.00",
			"Anticipo requerido (50%)",
			"$260.00",
			"Notas",
			"Nota cliente con piña, café y corazón."
		);
		assertThat(text).doesNotContain("margin", "cost", "ingredient", "token", "password", "df435de3");
	}
}
