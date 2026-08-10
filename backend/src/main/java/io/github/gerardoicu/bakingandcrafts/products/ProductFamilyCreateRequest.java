package io.github.gerardoicu.bakingandcrafts.products;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record ProductFamilyCreateRequest(
	@NotBlank
	@Size(max = 120)
	String displayName,

	@Positive
	int sortOrder
) {
}
