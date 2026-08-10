package io.github.gerardoicu.bakingandcrafts.products;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProductUpdateRequest(
	@NotNull UUID familyId,
	@NotBlank @Size(max = 120) String name,
	@Size(max = 1000) String description
) {
}
