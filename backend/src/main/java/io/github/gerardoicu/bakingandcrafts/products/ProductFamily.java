package io.github.gerardoicu.bakingandcrafts.products;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "product_families")
class ProductFamily {

	@Id
	@GeneratedValue
	private UUID id;

	@Column(nullable = false, unique = true, length = 64)
	private String code;

	@Column(nullable = false, unique = true, length = 120, name = "display_name")
	private String displayName;

	@Column(nullable = false, unique = true, length = 120, name = "normalized_name")
	private String normalizedName;

	@Column(nullable = false, unique = true, name = "sort_order")
	private int sortOrder;

	@Column(nullable = false)
	private boolean active;

	@Column(nullable = false, name = "created_at")
	private java.time.Instant createdAt;

	@Column(nullable = false, name = "updated_at")
	private java.time.Instant updatedAt;

	protected ProductFamily() {
	}

	ProductFamily(CatalogName name, int sortOrder, java.time.Instant now) {
		this.code = codeFrom(name.normalizedValue());
		this.displayName = name.displayValue();
		this.normalizedName = name.normalizedValue();
		this.sortOrder = sortOrder;
		this.active = true;
		this.createdAt = now;
		this.updatedAt = now;
	}

	UUID id() {
		return id;
	}

	String code() {
		return code;
	}

	String displayName() {
		return displayName;
	}

	String normalizedName() {
		return normalizedName;
	}

	int sortOrder() {
		return sortOrder;
	}

	boolean active() {
		return active;
	}

	java.time.Instant updatedAt() {
		return updatedAt;
	}

	void update(CatalogName name, int sortOrder, java.time.Instant now) {
		this.code = codeFrom(name.normalizedValue());
		this.displayName = name.displayValue();
		this.normalizedName = name.normalizedValue();
		this.sortOrder = sortOrder;
		this.updatedAt = now;
	}

	void deactivate(java.time.Instant now) {
		if (!active) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_FAMILY_ALREADY_INACTIVE,
				org.springframework.http.HttpStatus.CONFLICT,
				"Product family is already inactive."
			);
		}
		active = false;
		updatedAt = now;
	}

	void reactivate(java.time.Instant now) {
		if (active) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_FAMILY_ALREADY_ACTIVE,
				org.springframework.http.HttpStatus.CONFLICT,
				"Product family is already active."
			);
		}
		active = true;
		updatedAt = now;
	}

	private String codeFrom(String value) {
		String code = value
			.replace("á", "a")
			.replace("é", "e")
			.replace("í", "i")
			.replace("ó", "o")
			.replace("ú", "u")
			.replace("ñ", "n")
			.replaceAll("[^a-z0-9]+", "-")
			.replaceAll("(^-|-$)", "");
		return code.isBlank() ? UUID.randomUUID().toString() : code;
	}
}
