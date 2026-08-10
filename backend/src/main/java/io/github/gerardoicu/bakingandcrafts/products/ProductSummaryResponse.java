package io.github.gerardoicu.bakingandcrafts.products;

import java.time.Instant;
import java.util.UUID;

public record ProductSummaryResponse(
	UUID id,
	String name,
	UUID familyId,
	String familyDisplayName,
	boolean active,
	Instant updatedAt,
	boolean hasImage
) {
}
