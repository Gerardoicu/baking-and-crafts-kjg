package io.github.gerardoicu.bakingandcrafts.clients;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ClientAddressRequest(
	UUID id,

	@Size(max = 80)
	String label,

	@NotBlank
	@Size(max = 500)
	String addressText
) {
}
