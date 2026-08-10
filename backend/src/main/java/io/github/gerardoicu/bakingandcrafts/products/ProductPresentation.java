package io.github.gerardoicu.bakingandcrafts.products;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
	name = "product_presentations",
	uniqueConstraints = @UniqueConstraint(
		name = "uq_product_presentations_product_label",
		columnNames = { "product_id", "normalized_label" }
	)
)
class ProductPresentation {

	@Id
	@GeneratedValue
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "product_id", nullable = false)
	private Product product;

	@Column(nullable = false, length = 120)
	private String label;

	@Column(nullable = false, length = 120, name = "normalized_label")
	private String normalizedLabel;

	@Column(nullable = false, precision = 12, scale = 2, name = "current_price")
	private BigDecimal currentPrice;

	@Column(nullable = false)
	private boolean active;

	@Column(nullable = false, name = "created_at")
	private Instant createdAt;

	@Column(nullable = false, name = "updated_at")
	private Instant updatedAt;

	protected ProductPresentation() {
	}

	ProductPresentation(Product product, CatalogName label, BigDecimal currentPrice, Instant now) {
		this.product = product;
		this.label = label.displayValue();
		this.normalizedLabel = label.normalizedValue();
		this.currentPrice = Money.requirePositive(currentPrice);
		this.active = true;
		this.createdAt = now;
		this.updatedAt = now;
	}

	UUID id() {
		return id;
	}

	Product product() {
		return product;
	}

	String label() {
		return label;
	}

	String normalizedLabel() {
		return normalizedLabel;
	}

	BigDecimal currentPrice() {
		return currentPrice;
	}

	boolean active() {
		return active;
	}

	void update(CatalogName label, BigDecimal currentPrice, Instant now) {
		this.label = label.displayValue();
		this.normalizedLabel = label.normalizedValue();
		this.currentPrice = Money.requirePositive(currentPrice);
		this.updatedAt = now;
	}

	void deactivate(Instant now) {
		if (!active) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_PRESENTATION_ALREADY_INACTIVE,
				org.springframework.http.HttpStatus.CONFLICT,
				"Product presentation is already inactive."
			);
		}
		this.active = false;
		this.updatedAt = now;
	}

	void reactivate(Instant now) {
		if (active) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_PRESENTATION_ALREADY_ACTIVE,
				org.springframework.http.HttpStatus.CONFLICT,
				"Product presentation is already active."
			);
		}
		this.active = true;
		this.updatedAt = now;
	}
}
