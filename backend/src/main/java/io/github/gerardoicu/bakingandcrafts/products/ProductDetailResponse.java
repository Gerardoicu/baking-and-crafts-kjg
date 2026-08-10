package io.github.gerardoicu.bakingandcrafts.products;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ProductDetailResponse(
	UUID id,
	String name,
	UUID familyId,
	String familyDisplayName,
	String description,
	boolean active,
	Instant createdAt,
	Instant updatedAt,
	ProductImageMetadataResponse image,
	List<ProductPresentationResponse> presentations
) {

	static ProductDetailResponse from(
		Product product,
		ProductImageMetadataResponse image,
		List<ProductPresentationResponse> presentations
	) {
		return new ProductDetailResponse(
			product.id(),
			product.name(),
			product.family().id(),
			product.family().displayName(),
			product.description(),
			product.active(),
			product.createdAt(),
			product.updatedAt(),
			image,
			presentations
		);
	}
}
