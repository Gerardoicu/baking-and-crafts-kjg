package io.github.gerardoicu.bakingandcrafts.quotations;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType0Font;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.util.Matrix;
import org.springframework.stereotype.Component;

@Component
class QuotationPdfGenerator {

	private static final String BUSINESS_NAME = "KJG Repostería y Manualidades";
	private static final ZoneId BUSINESS_ZONE = ZoneId.of("America/Mexico_City");
	private static final Locale MEXICO_LOCALE = Locale.forLanguageTag("es-MX");
	private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter
		.ofPattern("d 'de' MMMM 'de' yyyy, h:mm a", MEXICO_LOCALE)
		.withZone(BUSINESS_ZONE);
	private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter
		.ofPattern("d 'de' MMMM 'de' yyyy", MEXICO_LOCALE);
	private static final DecimalFormat MONEY_FORMAT = new DecimalFormat(
		"$#,##0.00",
		DecimalFormatSymbols.getInstance(MEXICO_LOCALE)
	);
	private static final DecimalFormat PERCENT_FORMAT = new DecimalFormat(
		"#,##0.##",
		DecimalFormatSymbols.getInstance(MEXICO_LOCALE)
	);

	private static final PDRectangle PAGE_SIZE = PDRectangle.LETTER;
	private static final float MARGIN = 44;
	private static final float FOOTER_Y = 28;
	private static final float CONTENT_BOTTOM = 60;
	private static final float TABLE_HEADER_HEIGHT = 22;
	private static final float ROW_PADDING = 7;
	private static final float LINE_HEIGHT = 12;
	private static final float TABLE_X = MARGIN;
	private static final float TABLE_WIDTH = PAGE_SIZE.getWidth() - (MARGIN * 2);
	private static final float QUANTITY_WIDTH = 54;
	private static final float UNIT_PRICE_WIDTH = 92;
	private static final float AMOUNT_WIDTH = 92;
	private static final float PRODUCT_WIDTH = TABLE_WIDTH - QUANTITY_WIDTH - UNIT_PRICE_WIDTH - AMOUNT_WIDTH;

	private static final Color BERRY = new Color(154, 29, 45);
	private static final Color BLUSH = new Color(249, 202, 200);
	private static final Color LIGHT_BLUSH = new Color(252, 236, 235);
	private static final Color CREAM = new Color(253, 247, 243);
	private static final Color CHOCOLATE = new Color(100, 40, 20);
	private static final Color GOLD = new Color(194, 154, 47);
	private static final Color BORDER = new Color(228, 199, 189);
	private static final Color SECONDARY_TEXT = new Color(89, 63, 53);
	private static final Color WATERMARK = new Color(249, 202, 200);

	private final PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
	private final PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
	private final PDType1Font italic = new PDType1Font(Standard14Fonts.FontName.HELVETICA_OBLIQUE);

	byte[] generate(QuotationVersionResponse version) {
		try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
			PDFont watermarkFont = loadWatermarkFont(document);
			PdfPage page = newPage(document, version, 1, watermarkFont);
			float y = drawHeader(page, version);
			y = drawInformationBlock(page, version, y - 20);
			y = drawTableHeader(page, y - 24);

			for (QuotationVersionLineResponse line : version.lines()) {
				float rowHeight = rowHeight(line);
				if (y - rowHeight < CONTENT_BOTTOM) {
					page.close();
					page = newPage(document, version, document.getNumberOfPages() + 1, watermarkFont);
					y = drawTableHeader(page, drawHeader(page, version) - 24);
				}
				y = drawLineRow(page, line, y, rowHeight);
			}

			y -= 18;
			if (y - totalsHeight(version) < CONTENT_BOTTOM) {
				page.close();
				page = newPage(document, version, document.getNumberOfPages() + 1, watermarkFont);
				y = drawHeader(page, version) - 24;
			}
			y = drawTotals(page, version, y);

			if (version.notes() != null && !version.notes().isBlank()) {
				float notesHeight = sectionHeight(version.notes(), 90);
				if (y - notesHeight < CONTENT_BOTTOM) {
					page.close();
					page = newPage(document, version, document.getNumberOfPages() + 1, watermarkFont);
					y = drawHeader(page, version) - 24;
				}
				drawNotes(page, version.notes(), y - 18);
			}

			page.close();
			document.save(output);
			return output.toByteArray();
		}
		catch (IOException ex) {
			throw new IllegalStateException("PDF generation failed.", ex);
		}
	}

	private PdfPage newPage(PDDocument document, QuotationVersionResponse version, int pageNumber, PDFont watermarkFont) throws IOException {
		PDPage pdPage = new PDPage(PAGE_SIZE);
		document.addPage(pdPage);
		PDPageContentStream content = new PDPageContentStream(document, pdPage);
		PdfPage page = new PdfPage(content);
		drawBackground(page);
		drawWatermark(page, watermarkFont);
		drawFooter(page, version, pageNumber);
		return page;
	}

	private PDFont loadWatermarkFont(PDDocument document) throws IOException {
		try (InputStream font = getClass().getResourceAsStream("/fonts/greatvibes/GreatVibes-Regular.ttf")) {
			if (font == null) {
				return new PDType1Font(Standard14Fonts.FontName.TIMES_BOLD_ITALIC);
			}
			return PDType0Font.load(document, font, true);
		}
	}

	private void drawBackground(PdfPage page) throws IOException {
		page.content.setNonStrokingColor(CREAM);
		page.content.addRect(0, 0, PAGE_SIZE.getWidth(), PAGE_SIZE.getHeight());
		page.content.fill();
	}

	private void drawWatermark(PdfPage page, PDFont watermarkFont) throws IOException {
		int fontSize = 168;
		float x = 48;
		page.content.saveGraphicsState();
		page.content.setNonStrokingColor(WATERMARK);
		page.content.beginText();
		page.content.setFont(watermarkFont, fontSize);
		page.content.setTextMatrix(new Matrix(1, 0, 0, 1, x, 435));
		page.content.showText("KJG");
		page.content.endText();
		page.content.restoreGraphicsState();
	}

	private float drawHeader(PdfPage page, QuotationVersionResponse version) throws IOException {
		float y = 744;
		page.text(bold, 18, MARGIN, y, BUSINESS_NAME, BERRY);
		page.text(bold, 26, 396, y - 2, "Cotización", CHOCOLATE);
		y -= 28;
		page.text(bold, 15, 396, y, version.quotationNumber(), BERRY);
		page.text(regular, 11, 396, y - 16, "Revisión " + version.revision(), SECONDARY_TEXT);
		page.line(MARGIN, y - 28, PAGE_SIZE.getWidth() - MARGIN, y - 28, GOLD, 1.2f);
		return y - 46;
	}

	private float drawInformationBlock(PdfPage page, QuotationVersionResponse version, float y) throws IOException {
		float blockHeight = 112;
		page.roundedRect(MARGIN, y - blockHeight, TABLE_WIDTH, blockHeight, null, BORDER);
		float leftX = MARGIN + 16;
		float rightX = MARGIN + 312;
		float textY = y - 22;

		labelValue(page, "Cliente", version.clientName(), leftX, textY, 250);
		labelValue(page, "Teléfono (WhatsApp)", version.clientPhone(), leftX, textY - 38, 250);
		labelValue(page, "Emitida", formatIssueDate(version), rightX, textY, 224);
		labelValue(page, "Vigente hasta", DATE_FORMATTER.format(version.expiresOn()), rightX, textY - 38, 224);
		labelValue(page, "Cotización", version.quotationNumber(), leftX, textY - 76, 250);
		labelValue(page, "Revisión", String.valueOf(version.revision()), rightX, textY - 76, 224);
		return y - blockHeight;
	}

	private void labelValue(PdfPage page, String label, String value, float x, float y, float width) throws IOException {
		page.text(bold, 8, x, y, label, BERRY);
		List<String> lines = wrap(value, regular, 10, width);
		for (int index = 0; index < Math.min(lines.size(), 2); index++) {
			page.text(regular, 10, x, y - 13 - (index * LINE_HEIGHT), lines.get(index), CHOCOLATE);
		}
	}

	private float drawTableHeader(PdfPage page, float y) throws IOException {
		page.rect(TABLE_X, y - TABLE_HEADER_HEIGHT, TABLE_WIDTH, TABLE_HEADER_HEIGHT, null, BORDER);
		float textY = y - 15;
		page.text(bold, 9, TABLE_X + 8, textY, "Cantidad", CHOCOLATE);
		page.text(bold, 9, TABLE_X + QUANTITY_WIDTH + 8, textY, "Producto y presentación", CHOCOLATE);
		page.textRight(bold, 9, TABLE_X + QUANTITY_WIDTH + PRODUCT_WIDTH + UNIT_PRICE_WIDTH - 8, textY, "Precio unitario", CHOCOLATE);
		page.textRight(bold, 9, TABLE_X + TABLE_WIDTH - 8, textY, "Importe", CHOCOLATE);
		return y - TABLE_HEADER_HEIGHT;
	}

	private float drawLineRow(PdfPage page, QuotationVersionLineResponse line, float y, float rowHeight) throws IOException {
		page.rect(TABLE_X, y - rowHeight, TABLE_WIDTH, rowHeight, null, BORDER);
		float top = y - ROW_PADDING - 9;
		page.text(regular, 10, TABLE_X + 8, top, String.valueOf(line.quantity()), CHOCOLATE);
		List<String> productLines = wrap(line.productName() + " - " + line.presentationLabel(), bold, 10, PRODUCT_WIDTH - 16);
		float productY = top;
		for (String productLine : productLines) {
			page.text(bold, 10, TABLE_X + QUANTITY_WIDTH + 8, productY, productLine, CHOCOLATE);
			productY -= LINE_HEIGHT;
		}
		if (line.customizationNote() != null && !line.customizationNote().isBlank()) {
			for (String noteLine : wrap("Nota: " + line.customizationNote(), italic, 8, PRODUCT_WIDTH - 16)) {
				page.text(italic, 8, TABLE_X + QUANTITY_WIDTH + 8, productY, noteLine, SECONDARY_TEXT);
				productY -= 10;
			}
		}
		page.textRight(regular, 10, TABLE_X + QUANTITY_WIDTH + PRODUCT_WIDTH + UNIT_PRICE_WIDTH - 8, top, money(line.unitPrice()), CHOCOLATE);
		page.textRight(bold, 10, TABLE_X + TABLE_WIDTH - 8, top, money(line.lineTotal()), CHOCOLATE);
		return y - rowHeight;
	}

	private float rowHeight(QuotationVersionLineResponse line) throws IOException {
		int productLines = wrap(line.productName() + " - " + line.presentationLabel(), bold, 10, PRODUCT_WIDTH - 16).size();
		int noteLines = line.customizationNote() == null || line.customizationNote().isBlank()
			? 0
			: wrap("Nota: " + line.customizationNote(), italic, 8, PRODUCT_WIDTH - 16).size();
		return Math.max(34, ROW_PADDING * 2 + (productLines * LINE_HEIGHT) + (noteLines * 10));
	}

	private float drawTotals(PdfPage page, QuotationVersionResponse version, float y) throws IOException {
		float x = 342;
		float width = 226;
		float height = totalsHeight(version);
		page.roundedRect(x, y - height, width, height, null, BORDER);
		page.text(regular, 10, x + 14, y - 22, "Anticipo requerido (" + percent(version.depositPercent()) + "%):", SECONDARY_TEXT);
		page.textRight(bold, 11, x + width - 14, y - 22, money(version.depositAmount()), CHOCOLATE);
		page.line(x + 14, y - 38, x + width - 14, y - 38, GOLD, 1f);
		page.text(bold, 12, x + 14, y - 58, "Total", BERRY);
		page.textRight(bold, 18, x + width - 14, y - 58, money(version.total()), BERRY);
		return y - height;
	}

	private float totalsHeight(QuotationVersionResponse version) {
		return 74;
	}

	private void drawNotes(PdfPage page, String notes, float y) throws IOException {
		float height = sectionHeight(notes, TABLE_WIDTH - 28);
		page.roundedRect(MARGIN, y - height, TABLE_WIDTH, height, null, BORDER);
		page.text(bold, 11, MARGIN + 14, y - 18, "Notas", BERRY);
		float textY = y - 34;
		for (String line : wrap(notes, regular, 9, TABLE_WIDTH - 28)) {
			page.text(regular, 9, MARGIN + 14, textY, line, CHOCOLATE);
			textY -= 11;
		}
	}

	private float sectionHeight(String text, float width) throws IOException {
		return 44 + (wrap(text, regular, 9, width).size() * 11);
	}

	private void drawFooter(PdfPage page, QuotationVersionResponse version, int pageNumber) throws IOException {
		page.line(MARGIN, 42, PAGE_SIZE.getWidth() - MARGIN, 42, BORDER, 0.8f);
		String footer = version.quotationNumber() + " · Rev. " + version.revision() + " · Página " + pageNumber;
		page.text(regular, 8, MARGIN, FOOTER_Y, footer, SECONDARY_TEXT);
	}

	private String formatIssueDate(QuotationVersionResponse version) {
		return DATE_TIME_FORMATTER.format(version.issuedAt())
			.replace("a. m.", "a. m.")
			.replace("p. m.", "p. m.")
			.replace("a.m.", "a. m.")
			.replace("p.m.", "p. m.")
			.replace("AM", "a. m.")
			.replace("PM", "p. m.");
	}

	private String money(BigDecimal value) {
		return MONEY_FORMAT.format(value);
	}

	private String percent(BigDecimal value) {
		return PERCENT_FORMAT.format(value.stripTrailingZeros());
	}

	private List<String> wrap(String value, PDFont font, int size, float maxWidth) throws IOException {
		List<String> lines = new ArrayList<>();
		String cleaned = safe(value);
		String[] paragraphs = cleaned.split(" ");
		StringBuilder current = new StringBuilder();
		for (String word : paragraphs) {
			String candidate = current.isEmpty() ? word : current + " " + word;
			if (width(font, size, candidate) <= maxWidth) {
				current = new StringBuilder(candidate);
			}
			else {
				if (!current.isEmpty()) {
					lines.add(current.toString());
				}
				current = new StringBuilder(word);
			}
		}
		if (!current.isEmpty()) {
			lines.add(current.toString());
		}
		return lines.isEmpty() ? List.of("") : lines;
	}

	private float width(PDFont font, int size, String text) throws IOException {
		return font.getStringWidth(safe(text)) / 1000 * size;
	}

	private String safe(String value) {
		return value
			.replace('\n', ' ')
			.replace('\r', ' ')
			.replace('\t', ' ')
			.replace("  ", " ");
	}

	private final class PdfPage {
		private final PDPageContentStream content;

		private PdfPage(PDPageContentStream content) {
			this.content = content;
		}

		private void text(PDFont font, int size, float x, float y, String text, Color color) throws IOException {
			content.beginText();
			content.setNonStrokingColor(color);
			content.setFont(font, size);
			content.newLineAtOffset(x, y);
			content.showText(safe(text));
			content.endText();
		}

		private void textRight(PDFont font, int size, float rightX, float y, String text, Color color) throws IOException {
			text(font, size, rightX - width(font, size, text), y, text, color);
		}

		private void line(float x1, float y1, float x2, float y2, Color color, float width) throws IOException {
			content.setStrokingColor(color);
			content.setLineWidth(width);
			content.moveTo(x1, y1);
			content.lineTo(x2, y2);
			content.stroke();
		}

		private void rect(float x, float y, float width, float height, Color fill, Color stroke) throws IOException {
			if (fill != null) {
				content.setNonStrokingColor(fill);
				content.addRect(x, y, width, height);
				content.fill();
			}
			content.setStrokingColor(stroke);
			content.setLineWidth(0.6f);
			content.addRect(x, y, width, height);
			content.stroke();
		}

		private void roundedRect(float x, float y, float width, float height, Color fill, Color stroke) throws IOException {
			rect(x, y, width, height, fill, stroke);
		}

		private void close() throws IOException {
			content.close();
		}
	}
}
