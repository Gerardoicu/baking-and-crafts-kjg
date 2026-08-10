package io.github.gerardoicu.bakingandcrafts.products;

import java.util.UUID;

public record ProductFamilyResponse(
	UUID id,
	String code,
	String displayName,
	int sortOrder
) {

	static ProductFamilyResponse from(ProductFamily family) {
		return new ProductFamilyResponse(family.id(), family.code(), family.displayName(), family.sortOrder());
	}
}
