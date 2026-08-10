package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "quotations")
class Quotation {

	@Id
	@GeneratedValue
	private UUID id;

	@Column(nullable = false, name = "client_id")
	private UUID clientId;

	@Column(unique = true, length = 15, name = "quotation_number")
	private String quotationNumber;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 16)
	private QuotationStatus status;

	@Column(nullable = false, name = "current_revision")
	private int currentRevision;

	@Column(nullable = false, name = "draft_validity_days")
	private int draftValidityDays;

	@Column(nullable = false, precision = 5, scale = 2, name = "draft_deposit_percent")
	private BigDecimal draftDepositPercent;

	@Column(length = 1000, name = "draft_notes")
	private String draftNotes;

	@Version
	@Column(nullable = false)
	private long version;

	@Column(nullable = false, name = "created_at")
	private Instant createdAt;

	@Column(nullable = false, name = "updated_at")
	private Instant updatedAt;

	protected Quotation() {
	}

	Quotation(UUID clientId, Instant now) {
		this.clientId = clientId;
		this.status = QuotationStatus.DRAFT;
		this.currentRevision = 1;
		this.draftValidityDays = 5;
		this.draftDepositPercent = MoneyValues.percent(BigDecimal.valueOf(50));
		this.createdAt = now;
		this.updatedAt = now;
	}

	UUID id() {
		return id;
	}

	UUID clientId() {
		return clientId;
	}

	String quotationNumber() {
		return quotationNumber;
	}

	QuotationStatus status() {
		return status;
	}

	int currentRevision() {
		return currentRevision;
	}

	int draftValidityDays() {
		return draftValidityDays;
	}

	BigDecimal draftDepositPercent() {
		return draftDepositPercent;
	}

	String draftNotes() {
		return draftNotes;
	}

	Instant updatedAt() {
		return updatedAt;
	}

	void updateDraft(UUID clientId, int validityDays, BigDecimal depositPercent, String notes, Instant now) {
		this.clientId = clientId;
		this.draftValidityDays = Math.max(validityDays, 1);
		this.draftDepositPercent = MoneyValues.percent(depositPercent);
		this.draftNotes = clean(notes);
		this.updatedAt = now;
	}

	void markIssued(String quotationNumber, Instant now) {
		if (this.quotationNumber == null) {
			this.quotationNumber = quotationNumber;
		}
		this.status = QuotationStatus.ISSUED;
		this.updatedAt = now;
	}

	void createDraftRevision(Instant now) {
		this.status = QuotationStatus.DRAFT;
		this.currentRevision += 1;
		this.draftValidityDays = 5;
		this.updatedAt = now;
	}

	private String clean(String value) {
		if (value == null || value.isBlank()) {
			return null;
		}
		return value.trim();
	}
}
