package io.github.gerardoicu.bakingandcrafts.products;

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
	name = "products",
	uniqueConstraints = @UniqueConstraint(
		name = "uq_products_family_normalized_name",
		columnNames = { "family_id", "normalized_name" }
	)
)
class Product {

	@Id
	@GeneratedValue
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "family_id", nullable = false)
	private ProductFamily family;

	@Column(nullable = false, length = 120)
	private String name;

	@Column(nullable = false, length = 120, name = "normalized_name")
	private String normalizedName;

	@Column(length = 1000)
	private String description;

	@Column(nullable = false)
	private boolean active;

	@Column(nullable = false, name = "created_at")
	private Instant createdAt;

	@Column(nullable = false, name = "updated_at")
	private Instant updatedAt;

	protected Product() {
	}

	Product(ProductFamily family, ProductName name, String description, Instant now) {
		this.family = family;
		this.name = name.displayValue();
		this.normalizedName = name.normalizedValue();
		this.description = cleanDescription(description);
		this.active = true;
		this.createdAt = now;
		this.updatedAt = now;
	}

	UUID id() {
		return id;
	}

	ProductFamily family() {
		return family;
	}

	String name() {
		return name;
	}

	String normalizedName() {
		return normalizedName;
	}

	String description() {
		return description;
	}

	boolean active() {
		return active;
	}

	Instant createdAt() {
		return createdAt;
	}

	Instant updatedAt() {
		return updatedAt;
	}

	void update(ProductFamily family, ProductName name, String description, Instant now) {
		this.family = family;
		this.name = name.displayValue();
		this.normalizedName = name.normalizedValue();
		this.description = cleanDescription(description);
		this.updatedAt = now;
	}

	void deactivate(Instant now) {
		if (!active) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_ALREADY_INACTIVE,
				org.springframework.http.HttpStatus.CONFLICT,
				"Product is already inactive."
			);
		}
		active = false;
		updatedAt = now;
	}

	void reactivate(Instant now) {
		if (active) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_ALREADY_ACTIVE,
				org.springframework.http.HttpStatus.CONFLICT,
				"Product is already active."
			);
		}
		active = true;
		updatedAt = now;
	}

	private String cleanDescription(String value) {
		if (value == null || value.isBlank()) {
			return null;
		}
		return value.trim();
	}
}
