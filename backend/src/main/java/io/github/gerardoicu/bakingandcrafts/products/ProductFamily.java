package io.github.gerardoicu.bakingandcrafts.products;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "product_families")
class ProductFamily {

	@Id
	private UUID id;

	@Column(nullable = false, unique = true, length = 64)
	private String code;

	@Column(nullable = false, unique = true, length = 120, name = "display_name")
	private String displayName;

	@Column(nullable = false, unique = true, name = "sort_order")
	private int sortOrder;

	@Column(nullable = false)
	private boolean active;

	protected ProductFamily() {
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

	int sortOrder() {
		return sortOrder;
	}

	boolean active() {
		return active;
	}
}
