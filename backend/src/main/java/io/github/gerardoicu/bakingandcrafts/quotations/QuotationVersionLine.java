package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "quotation_version_lines")
class QuotationVersionLine {

	@Id
	@GeneratedValue
	private UUID id;

	@Column(nullable = false, name = "version_id")
	private UUID versionId;

	@Column(name = "presentation_id")
	private UUID presentationId;

	@Column(nullable = false, length = 120, name = "product_name")
	private String productName;

	@Column(nullable = false, length = 120, name = "presentation_label")
	private String presentationLabel;

	@Column(nullable = false)
	private int quantity;

	@Column(nullable = false, precision = 12, scale = 2, name = "unit_price")
	private BigDecimal unitPrice;

	@Column(nullable = false, precision = 12, scale = 2, name = "line_total")
	private BigDecimal lineTotal;

	@Column(length = 500, name = "customization_note")
	private String customizationNote;

	@Column(nullable = false, name = "sort_order")
	private int sortOrder;

	protected QuotationVersionLine() {
	}

	QuotationVersionLine(UUID versionId, UUID presentationId, String productName, String presentationLabel, int quantity, BigDecimal unitPrice, BigDecimal lineTotal, String customizationNote, int sortOrder) {
		this.versionId = versionId;
		this.presentationId = presentationId;
		this.productName = productName;
		this.presentationLabel = presentationLabel;
		this.quantity = quantity;
		this.unitPrice = unitPrice;
		this.lineTotal = lineTotal;
		this.customizationNote = customizationNote;
		this.sortOrder = sortOrder;
	}

	UUID id() {
		return id;
	}

	UUID versionId() {
		return versionId;
	}

	String productName() {
		return productName;
	}

	UUID presentationId() {
		return presentationId;
	}

	String presentationLabel() {
		return presentationLabel;
	}

	int quantity() {
		return quantity;
	}

	BigDecimal unitPrice() {
		return unitPrice;
	}

	BigDecimal lineTotal() {
		return lineTotal;
	}

	String customizationNote() {
		return customizationNote;
	}

	int sortOrder() {
		return sortOrder;
	}
}
