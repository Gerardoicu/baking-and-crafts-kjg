package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "quotation_draft_lines")
class QuotationDraftLine {

	@Id
	@GeneratedValue
	private UUID id;

	@Column(nullable = false, name = "quotation_id")
	private UUID quotationId;

	@Column(nullable = false, name = "presentation_id")
	private UUID presentationId;

	@Column(nullable = false)
	private int quantity;

	@Column(nullable = false, precision = 12, scale = 2, name = "quoted_unit_price")
	private BigDecimal quotedUnitPrice;

	@Column(length = 500, name = "customization_note")
	private String customizationNote;

	@Column(nullable = false, name = "sort_order")
	private int sortOrder;

	protected QuotationDraftLine() {
	}

	QuotationDraftLine(UUID quotationId, UUID presentationId, int quantity, BigDecimal quotedUnitPrice, String customizationNote, int sortOrder) {
		this.quotationId = quotationId;
		this.presentationId = presentationId;
		this.quantity = quantity;
		this.quotedUnitPrice = MoneyValues.money(quotedUnitPrice);
		this.customizationNote = clean(customizationNote);
		this.sortOrder = sortOrder;
	}

	UUID id() {
		return id;
	}

	UUID quotationId() {
		return quotationId;
	}

	UUID presentationId() {
		return presentationId;
	}

	BigDecimal quotedUnitPrice() {
		return quotedUnitPrice;
	}

	int quantity() {
		return quantity;
	}

	String customizationNote() {
		return customizationNote;
	}

	int sortOrder() {
		return sortOrder;
	}

	void update(int quantity, String customizationNote, int sortOrder) {
		this.quantity = quantity;
		this.customizationNote = clean(customizationNote);
		this.sortOrder = sortOrder;
	}

	private String clean(String value) {
		if (value == null || value.isBlank()) {
			return null;
		}
		return value.trim();
	}
}
