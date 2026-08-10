package io.github.gerardoicu.bakingandcrafts.quotations;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.springframework.stereotype.Component;

@Component
class QuotationPdfGenerator {

	private static final String BUSINESS_NAME = "KJG Repostería y Manualidades";

	byte[] generate(QuotationVersionResponse version) {
		try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
			PDPage page = new PDPage();
			document.addPage(page);
			try (PDPageContentStream content = new PDPageContentStream(document, page)) {
				PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
				PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
				float y = 740;
				text(content, bold, 18, 50, y, BUSINESS_NAME);
				y -= 30;
				text(content, bold, 13, 50, y, "Cotización " + version.quotationNumber() + " Rev. " + version.revision());
				y -= 20;
				text(content, regular, 11, 50, y, "Emitida: " + version.issuedAt() + "   Vigente hasta: " + version.expiresOn());
				y -= 20;
				text(content, regular, 11, 50, y, "Cliente: " + version.clientName() + "   Teléfono (WhatsApp): " + version.clientPhone());
				y -= 30;
				text(content, bold, 12, 50, y, "Detalle");
				y -= 18;
				for (QuotationVersionLineResponse line : version.lines()) {
					text(content, regular, 10, 50, y, line.quantity() + " x " + line.productName() + " - " + line.presentationLabel()
						+ "  $" + line.lineTotal());
					y -= 15;
					if (line.customizationNote() != null) {
						text(content, regular, 9, 70, y, "Nota: " + line.customizationNote());
						y -= 13;
					}
				}
				y -= 15;
				text(content, bold, 11, 50, y, "Total: $" + version.total());
				y -= 16;
				text(content, regular, 11, 50, y, "Anticipo requerido (" + version.depositPercent() + "%): $" + version.depositAmount());
				if (version.notes() != null) {
					y -= 18;
					text(content, regular, 10, 50, y, "Notas: " + version.notes());
				}
			}
			document.save(output);
			return output.toByteArray();
		}
		catch (IOException ex) {
			throw new IllegalStateException("PDF generation failed.", ex);
		}
	}

	private void text(PDPageContentStream content, PDType1Font font, int size, float x, float y, String text) throws IOException {
		content.beginText();
		content.setFont(font, size);
		content.newLineAtOffset(x, y);
		content.showText(safe(text));
		content.endText();
	}

	private String safe(String value) {
		return value.replace('\n', ' ').replace('\r', ' ');
	}
}
