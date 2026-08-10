package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "quotation_versions")
class QuotationVersion {

	@Id
	@GeneratedValue
	private UUID id;

	@Column(nullable = false, name = "quotation_id")
	private UUID quotationId;

	@Column(nullable = false, length = 15, name = "quotation_number")
	private String quotationNumber;

	@Column(nullable = false)
	private int revision;

	@Column(nullable = false, name = "issued_at")
	private Instant issuedAt;

	@Column(nullable = false, name = "expires_on")
	private LocalDate expiresOn;

	@Column(nullable = false, length = 160, name = "client_name")
	private String clientName;

	@Column(nullable = false, length = 40, name = "client_phone")
	private String clientPhone;

	@Column(nullable = false, name = "client_birthday")
	private LocalDate clientBirthday;

	@Column(nullable = false, precision = 5, scale = 2, name = "deposit_percent")
	private BigDecimal depositPercent;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal subtotal;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal total;

	@Column(nullable = false, precision = 12, scale = 2, name = "deposit_amount")
	private BigDecimal depositAmount;

	@Column(length = 1000)
	private String notes;

	protected QuotationVersion() {
	}

	QuotationVersion(
		Quotation quotation,
		Instant issuedAt,
		LocalDate expiresOn,
		String clientName,
		String clientPhone,
		LocalDate clientBirthday,
		BigDecimal subtotal,
		BigDecimal total,
		BigDecimal depositAmount
	) {
		this.quotationId = quotation.id();
		this.quotationNumber = quotation.quotationNumber();
		this.revision = quotation.currentRevision();
		this.issuedAt = issuedAt;
		this.expiresOn = expiresOn;
		this.clientName = clientName;
		this.clientPhone = clientPhone;
		this.clientBirthday = clientBirthday;
		this.depositPercent = quotation.draftDepositPercent();
		this.subtotal = subtotal;
		this.total = total;
		this.depositAmount = depositAmount;
		this.notes = quotation.draftNotes();
	}

	UUID id() {
		return id;
	}

	UUID quotationId() {
		return quotationId;
	}

	String quotationNumber() {
		return quotationNumber;
	}

	int revision() {
		return revision;
	}

	Instant issuedAt() {
		return issuedAt;
	}

	LocalDate expiresOn() {
		return expiresOn;
	}

	String clientName() {
		return clientName;
	}

	String clientPhone() {
		return clientPhone;
	}

	BigDecimal depositPercent() {
		return depositPercent;
	}

	BigDecimal subtotal() {
		return subtotal;
	}

	BigDecimal total() {
		return total;
	}

	BigDecimal depositAmount() {
		return depositAmount;
	}

	String notes() {
		return notes;
	}
}
