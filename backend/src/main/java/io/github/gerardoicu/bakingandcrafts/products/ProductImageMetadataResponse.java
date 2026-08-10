package io.github.gerardoicu.bakingandcrafts.products;

import java.util.UUID;

public record ProductImageMetadataResponse(
	UUID productId,
	String contentType,
	String originalFilename,
	long sizeBytes
) {
}
